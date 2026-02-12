require("dotenv").config();

const connectDB = require("./config/db");
const { client, connectRedis } = require("./config/redis");
const Event = require("./models/Event");

async function startWorker() {
  try {
    // Connect MongoDB
    await connectDB();

    // Connect Redis (VERY IMPORTANT)
    await connectRedis();

    console.log("Worker started... Waiting for events 🚀");

    while (true) {
      const data = await client.lPop("eventQueue");

      if (data) {
        const parsedEvent = JSON.parse(data);

        await Event.create({
          ...parsedEvent,
          status: "processed"
        });

        console.log("Event saved to MongoDB ✅");
      }

      await new Promise(resolve => setTimeout(resolve, 1000));
    }

  } catch (error) {
    console.error("Worker error:", error);
  }
}

startWorker();
