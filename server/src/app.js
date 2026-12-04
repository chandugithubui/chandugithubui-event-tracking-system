
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { connectRedis, client: redisClient } = require("./config/redis");
const eventRoutes = require("./routes/eventRoutes");

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const EVENT_CHANNEL = "eventflow:events";

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`Incoming request: ${req.method} ${req.originalUrl}`);
  next();
});

// Socket.IO connections
io.on("connection", (socket) => {
  console.log("Dashboard connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Dashboard disconnected:", socket.id);
  });
});

// Redis Pub/Sub subscriber
async function setupRedisSubscriber() {
  const subscriber = redisClient.duplicate();

  await subscriber.connect();

  await subscriber.subscribe(EVENT_CHANNEL, (message) => {
    try {
      const eventData = JSON.parse(message);

      console.log("Broadcasting processed event:", eventData.type);

      io.emit("event:processed", eventData);
    } catch (error) {
      console.error("Invalid Redis event message:", error);
    }
  });

  console.log("Redis Pub/Sub subscriber connected!");
}

// Basic API health
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Event Tracking System API is running...",
  });
});

// System health check
app.get("/api/health", async (req, res) => {
  try {
    const mongoStatus =
      mongoose.connection.readyState === 1
        ? "Connected"
        : "Disconnected";

    const redisStatus = redisClient.isReady
      ? "Connected"
      : "Disconnected";

    let workerStatus = "Not verified";

    if (redisClient.isReady) {
      const heartbeat = await redisClient.get(
        "eventflow:worker:heartbeat"
      );

      workerStatus = heartbeat ? "Running" : "Stopped";
    }

    const allHealthy =
      mongoStatus === "Connected" &&
      redisStatus === "Connected" &&
      workerStatus === "Running";

    res.status(allHealthy ? 200 : 503).json({
      success: allHealthy,
      message: "EventFlow system health status",
      services: {
        api: "Running",
        mongodb: mongoStatus,
        redis: redisStatus,
        worker: workerStatus,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health Check Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve system health",
    });
  }
});

// API routes
console.log("Registering event routes...");
app.use("/api/events", eventRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

// Start server after connections are ready
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await connectRedis();

    await setupRedisSubscriber();

    server.listen(PORT, () => {
      console.log("--------------------------------");
      console.log(`Server is running on port ${PORT}`);
      console.log("Socket.IO is ready!");
      console.log("EventFlow API is ready!");
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Server startup error:", error);
    process.exit(1);
  }
}

startServer();
