const express = require("express");
const router = express.Router();
const { addToQueue } = require("../services/queueService");
const Event = require("../models/Event");

// POST → Add event to Redis queue
router.post("/", async (req, res) => {
  try {
    const eventData = req.body;

    if (!eventData.type || !eventData.metadata) {
      return res.status(400).json({ message: "Invalid event data" });
    }

    await addToQueue(eventData);

    res.status(200).json({ message: "Event added to queue successfully" });
  } catch (error) {
    console.error("Error in event route:", error);
    res.status(500).json({ message: "Server error" });
  }
});


// ✅ GET → Fetch events from MongoDB
router.get("/", async (req, res) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 });
    res.status(200).json(events);
  } catch (error) {
    console.error("Error fetching events:", error);
    res.status(500).json({ message: "Error fetching events" });
  }
});

module.exports = router;
