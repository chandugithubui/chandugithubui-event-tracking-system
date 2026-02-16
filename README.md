# 🚀 Event Tracking System (Event-Driven Architecture)

A production-style event tracking system built using Node.js, Redis, MongoDB, and React.

This project demonstrates queue-based asynchronous processing using a background worker to improve scalability and performance.

---

## 🧠 Architecture Overview

Frontend → Express API → Redis Queue → Worker → MongoDB

Instead of directly saving events into the database, events are pushed into a Redis queue and processed asynchronously by a worker service.

This improves performance, reduces API latency, and decouples event generation from processing.

---

## 🔥 Features

- Redis-based event queue
- Background worker processing
- MongoDB data persistence
- Real-time event dashboard
- Decoupled architecture
- Asynchronous processing
- Scalable design

---

## 🛠 Tech Stack

- Node.js
- Express.js
- Redis
- MongoDB
- React.js
- Vite

---

## 📈 Why This Architecture?

- Reduces API response time
- Prevents blocking operations in Node.js
- Supports horizontal scaling (multiple workers)
- Follows event-driven design principles
- Improves system reliability under high traffic

---

## 🚀 How to Run Locally

### 1️⃣ Start Backend (API Server)

```bash
cd server
npm install
npm run dev
```

---

### 2️⃣ Start Worker (Queue Consumer)

```bash
cd server
npm run worker
```

---

### 3️⃣ Start Frontend (React App)

```bash
cd client
npm install
npm run dev
```

---

## 🧩 Future Improvements

- Retry mechanism for failed jobs
- Dead-letter queue implementation
- Docker containerization
- Deployment to cloud (AWS / Render / Vercel)
- Monitoring & logging system
