
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
    {
        eventId: {
            type: String,
            unique: true,
            sparse: true,
            index: true,
        },

        type: {
            type: String,
            required: [true, "Event type is required"],
            trim: true,
            minlength: [1, "Event type cannot be empty"],
            maxlength: [100, "Event type cannot exceed 100 characters"],
        },

        metadata: {
            type: mongoose.Schema.Types.Mixed,
            required: true,
            default: {},
            validate: {
                validator: (value) =>
                    value !== null &&
                    typeof value === "object" &&
                    !Array.isArray(value),
                message: "Metadata must be a valid object",
            },
        },

        status: {
            type: String,
            enum: ["pending", "processed", "failed"],
            default: "pending",
        },

        retryCount: {
            type: Number,
            default: 0,
            min: [0, "Retry count cannot be negative"],
        },

        lastError: {
            type: String,
            default: null,
        },

        processedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Event", eventSchema);
