
const express = require("express");
const router = express.Router();

const {
  createEvent,
  getEvents,
} = require("../controllers/eventController");

// POST: Add event to Redis queue
router.post("/", createEvent);

// GET: Fetch events from MongoDB
router.get("/", getEvents);

module.exports = router;
