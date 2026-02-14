const { createClient } = require("redis");
require("dotenv").config();

const client = createClient({
  url: process.env.REDIS_URL
});

client.on("error", (err) => {
  console.error("Redis Client Error ❌", err);
});

async function connectRedis() {
  await client.connect();
  console.log("Redis Connected Successfully 🚀");
}

module.exports = { client, connectRedis };
