const { client } = require("../config/redis");

async function addToQueue(eventData) {
  try {
    await client.rPush("eventQueue", JSON.stringify(eventData));
    console.log("Event added to Redis queue");
  } catch (error) {
    console.error("Error adding to queue:", error);
  }
}

module.exports = { addToQueue };
