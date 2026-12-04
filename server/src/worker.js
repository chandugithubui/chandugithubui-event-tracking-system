
require("dotenv").config();

const connectDB = require("./config/db");
const { client, connectRedis } = require("./config/redis");
const Event = require("./models/Event");

const MAIN_QUEUE = "eventQueue";
const PROCESSING_QUEUE = "processingQueue";
const FAILED_QUEUE = "failedEventQueue";

const EVENT_CHANNEL = "eventflow:events";

const HEARTBEAT_KEY = "eventflow:worker:heartbeat";
const HEARTBEAT_INTERVAL = 5000;
const HEARTBEAT_TTL = 15;

const MAX_RETRIES = 3;

let isShuttingDown = false;
let heartbeatTimer = null;
let workerLoopPromise = null;
let shutdownPromise = null;

// Atomically remove an event from one queue and add it to another.
// If the event was not found, nothing is added.
const ATOMIC_MOVE_SCRIPT = `
  local removed = redis.call("LREM", KEYS[1], 1, ARGV[1])

  if removed == 1 then
    redis.call("RPUSH", KEYS[2], ARGV[2])
    return 1
  end

  return 0
`;

async function moveEventAtomically(
  sourceQueue,
  targetQueue,
  originalData,
  updatedData
) {
  return client.eval(ATOMIC_MOVE_SCRIPT, {
    keys: [sourceQueue, targetQueue],
    arguments: [originalData, updatedData],
  });
}

// Update worker heartbeat
async function updateHeartbeat() {
  try {
    await client.set(
      HEARTBEAT_KEY,
      new Date().toISOString(),
      { EX: HEARTBEAT_TTL }
    );
  } catch (error) {
    console.error("Worker heartbeat error:", error.message);
  }
}

// Recover events left in processing queue after a crash
async function recoverProcessingQueue() {
  let recoveredCount = 0;

  while (true) {
    const data = await client.lMove(
      PROCESSING_QUEUE,
      MAIN_QUEUE,
      "LEFT",
      "RIGHT"
    );

    if (!data) break;

    recoveredCount++;
  }

  if (recoveredCount > 0) {
    console.log(
      `Recovered ${recoveredCount} unfinished event(s).`
    );
  }
}

// Move permanently invalid events to the failed queue
async function moveInvalidEventToFailedQueue(rawData, errorMessage) {
  const failedData = JSON.stringify({
    originalData: rawData,
    lastError: errorMessage,
    failedAt: new Date().toISOString(),
    reason: "Invalid event data",
  });

  const moved = await moveEventAtomically(
    PROCESSING_QUEUE,
    FAILED_QUEUE,
    rawData,
    failedData
  );

  if (moved === 1) {
    console.error("Invalid event moved to failed queue.");
  } else {
    console.warn("Invalid event was not found in processing queue.");
  }
}

// Process one event
async function processEvent(rawData) {
  let eventData;

  // Parse and validate the event separately
  try {
    eventData = JSON.parse(rawData);

    if (
      !eventData ||
      typeof eventData !== "object" ||
      Array.isArray(eventData) ||
      typeof eventData.eventId !== "string" ||
      !eventData.eventId.trim() ||
      typeof eventData.type !== "string" ||
      !eventData.type.trim()
    ) {
      throw new Error("Invalid event data or missing eventId/type.");
    }
  } catch (error) {
    console.error("Invalid event:", error.message);

    try {
      await moveInvalidEventToFailedQueue(
        rawData,
        error.message
      );
    } catch (queueError) {
      console.error(
        "Unable to move invalid event:",
        queueError.message
      );
    }

    return;
  }

  try {
    // Check whether this event was already saved
    let savedEvent = await Event.findOne({
      eventId: eventData.eventId,
    });

    let isNewEvent = false;

    if (!savedEvent) {
      try {
        savedEvent = await Event.create({
          ...eventData,
          status: "processed",
          retryCount: eventData.retryCount || 0,
          lastError: null,
          processedAt: new Date(),
        });

        isNewEvent = true;

        console.log(
          `Event saved to MongoDB: ${eventData.eventId}`
        );
      } catch (createError) {
        // Handle a duplicate eventId safely
        if (createError.code === 11000) {
          savedEvent = await Event.findOne({
            eventId: eventData.eventId,
          });

          if (!savedEvent) {
            throw createError;
          }

          console.log(
            `Duplicate prevented: ${eventData.eventId}`
          );
        } else {
          throw createError;
        }
      }
    } else {
      console.log(
        `Duplicate prevented: ${eventData.eventId}`
      );
    }

    // Publish only newly saved events
    if (isNewEvent) {
      const eventPayload = {
        _id: savedEvent._id.toString(),
        eventId: savedEvent.eventId,
        type: savedEvent.type,
        status: savedEvent.status,
        metadata: savedEvent.metadata || {},
        createdAt: savedEvent.createdAt,
      };

      try {
        await client.publish(
          EVENT_CHANNEL,
          JSON.stringify(eventPayload)
        );

        console.log("Real-time event published via Redis 🚀");
      } catch (publishError) {
        console.error(
          "Event saved, but real-time publishing failed:",
          publishError.message
        );
      }
    }

    // Acknowledge the event after MongoDB processing succeeds
    const removed = await client.lRem(
      PROCESSING_QUEUE,
      1,
      rawData
    );

    if (removed === 1) {
      console.log("Event processing completed ✅");
    } else {
      console.warn(
        "Processed event was not found in processing queue."
      );
    }

  } catch (error) {
    console.error("Event processing failed:", error.message);

    try {
      const retryCount =
        Number(eventData.retryCount || 0) + 1;

      const updatedEvent = {
        ...eventData,
        retryCount,
        lastError: error.message,
      };

      const targetQueue =
        retryCount <= MAX_RETRIES
          ? MAIN_QUEUE
          : FAILED_QUEUE;

      const moved = await moveEventAtomically(
        PROCESSING_QUEUE,
        targetQueue,
        rawData,
        JSON.stringify(updatedEvent)
      );

      if (moved !== 1) {
        console.warn(
          "Event was not found in processing queue. No queue transition performed."
        );
        return;
      }

      if (retryCount <= MAX_RETRIES) {
        console.log(
          `Retry ${retryCount}/${MAX_RETRIES}: Event requeued.`
        );
      } else {
        console.error(
          `Event moved to failed queue: ${eventData.eventId}`
        );
      }

    } catch (retryError) {
      console.error(
        "Unable to transition event between queues:",
        retryError.message
      );

      console.error(
        "Event remains in the processing queue for recovery."
      );
    }
  }
}

// Main worker loop
async function runWorkerLoop() {
  while (!isShuttingDown) {
    const data = await client.lMove(
      MAIN_QUEUE,
      PROCESSING_QUEUE,
      "LEFT",
      "RIGHT"
    );

    if (data) {
      await processEvent(data);
    } else {
      await new Promise((resolve) =>
        setTimeout(resolve, 1000)
      );
    }
  }
}

// Start worker
async function startWorker() {
  try {
    await connectDB();
    await connectRedis();

    console.log("Worker started... 🚀");

    await recoverProcessingQueue();

    await updateHeartbeat();

    heartbeatTimer = setInterval(
      updateHeartbeat,
      HEARTBEAT_INTERVAL
    );

    workerLoopPromise = runWorkerLoop();

    await workerLoopPromise;

    console.log("Worker stopped safely.");

  } catch (error) {
    console.error("Worker startup/runtime error:", error);
    process.exitCode = 1;
  }
}

// Graceful shutdown
async function shutdown(signal) {
  if (shutdownPromise) return shutdownPromise;

  shutdownPromise = (async () => {
    console.log(
      `\n${signal} received. Shutting down worker...`
    );

    isShuttingDown = true;

    try {
      // Wait for the worker loop and current event to finish
      if (workerLoopPromise) {
        await workerLoopPromise;
      }

      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }

      if (client.isReady) {
        await client.del(HEARTBEAT_KEY);
      }

      if (client.isOpen) {
        await client.quit();
      }

      console.log("Worker Redis connection closed.");
      console.log("Worker shutdown completed.");

    } catch (error) {
      console.error(
        "Worker shutdown error:",
        error.message
      );

      process.exitCode = 1;
    }
  })();

  return shutdownPromise;
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startWorker();
