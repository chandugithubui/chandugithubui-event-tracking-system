require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { connectRedis } = require("./config/redis");
const eventRoutes = require("./routes/eventRoutes");

const app = express();

// Connect to MongoDB
connectDB();

// Connect to Redis
connectRedis();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/events", eventRoutes);

app.get("/", (req, res) => {
  res.send("Event Tracking System API is running...");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
