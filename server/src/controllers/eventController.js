
const Event = require("../models/Event");
const { addToQueue } = require("../services/queueService");

// POST: Validate event and add it to Redis queue
const createEvent = async (req, res) => {
    try {
        const { type, metadata } = req.body || {};

        // Validate event type
        if (
            typeof type !== "string" ||
            type.trim().length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Event type is required and must be a valid string.",
            });
        }

        // Validate metadata
        if (
            metadata === null ||
            typeof metadata !== "object" ||
            Array.isArray(metadata)
        ) {
            return res.status(400).json({
                success: false,
                message: "Metadata is required and must be an object.",
            });
        }

        // Prepare clean event payload
        const eventData = {
            type: type.trim(),
            metadata,
            status: "pending",
        };

        // Add event to Redis queue
        await addToQueue(eventData);

        return res.status(202).json({
            success: true,
            message: "Event added to queue successfully.",
            data: {
                type: eventData.type,
                status: eventData.status,
            },
        });

    } catch (error) {
        console.error("Create Event Error:", error);

        return res.status(error.statusCode || 500).json({
            success: false,
            message:
                error.statusCode === 503
                    ? "Event queue is currently unavailable. Please try again."
                    : "Unable to process event. Please try again later.",
        });
    }
};


// GET: Fetch events from MongoDB
const getEvents = async (req, res) => {
    try {
        const events = await Event.find()
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: events.length,
            data: events,
        });

    } catch (error) {
        console.error("Fetch Events Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch events. Please try again later.",
        });
    }
};

module.exports = {
    createEvent,
    getEvents,
};
