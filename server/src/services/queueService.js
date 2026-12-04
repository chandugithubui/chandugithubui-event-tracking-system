
const { randomUUID } = require("crypto");
const { client } = require("../config/redis");

const QUEUE_NAME = "eventQueue";

async function addToQueue(eventData) {
  try {
    // Validate incoming event data
    if (
      !eventData ||
      typeof eventData !== "object" ||
      Array.isArray(eventData)
    ) {
      const error = new Error("Invalid event data.");
      error.statusCode = 400;
      throw error;
    }

    // Check Redis connection
    if (!client.isReady) {
      const error = new Error("Redis is not connected.");
      error.statusCode = 503;
      throw error;
    }

    // Prepare event with unique ID
    const eventWithId = {
      ...eventData,
      eventId: eventData.eventId || randomUUID(),
    };

    // Add event to Redis queue
    await client.rPush(
      QUEUE_NAME,
      JSON.stringify(eventWithId)
    );

    console.log(
      `Event added to Redis queue: ${eventWithId.eventId}`
    );

    return eventWithId;

  } catch (error) {
    console.error(
      "Error adding event to Redis queue:",
      error.message
    );

    // Preserve known status codes
    if (error.statusCode) {
      throw error;
    }

    // Convert unexpected Redis errors into service unavailable
    const queueError = new Error("Event queue is unavailable.");
    queueError.statusCode = 503;
    throw queueError;
  }
}

module.exports = { addToQueue };
