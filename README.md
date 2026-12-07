# 🚀 EventFlow – Real-Time Event Tracking & Analytics System

A full-stack, real-time event tracking and analytics platform built with **React 19, Node.js, Express.js, MongoDB, Redis and Socket.IO**.

EventFlow uses an event-driven architecture to receive, queue, process and store events asynchronously. A dedicated background worker consumes events from Redis, persists them in MongoDB and publishes real-time updates to the dashboard.

The project demonstrates practical backend concepts such as asynchronous job processing, message queues, background workers, real-time communication, health monitoring and distributed application architecture.

## 🌐 Live Demo

- **Frontend:** [EventFlow Live Dashboard](https://chandugithubui-event-tracking-syste.vercel.app/)
- **Backend API:** [EventFlow API](https://chandugithubui-event-tracking-system.onrender.com/)
- **Health Check:** [API Health Status](https://chandugithubui-event-tracking-system.onrender.com/api/health)
- **GitHub:** [EventFlow Repository](https://github.com/chandugithubui/chandugithubui-event-tracking-system)

## 🧠 Architecture Overview

EventFlow follows an event-driven architecture with asynchronous processing.

```mermaid
flowchart TD
    A["React 19 Dashboard"] --> B["Express REST API"]
    B --> C["Redis Event Queue"]
    C --> D["Background Worker"]
    D --> E["MongoDB"]
    D --> F["Redis Pub/Sub"]
    F --> G["Socket.IO"]
    G --> A
```

### How It Works

1. **Event Submission:** The React frontend sends an event to the Express API.
2. **Queueing:** The API adds the event to a Redis queue and responds without waiting for database processing.
3. **Background Processing:** A separate Node.js worker consumes events from the queue.
4. **Data Persistence:** The worker processes events and saves them in MongoDB.
5. **Real-Time Publishing:** The worker publishes processed event updates through Redis Pub/Sub.
6. **Live Dashboard:** Socket.IO delivers updates to the React dashboard without requiring a page refresh.

This approach separates event ingestion from event processing, helping reduce API response latency and making the system easier to scale.

## ✨ Features

### Event Processing
- Redis-based asynchronous event queue.
- Dedicated background worker for event processing.
- Separate processing and failed-event queue handling.
- Retry handling for failed event processing.
- Duplicate event prevention using event IDs.
- Worker crash recovery and graceful shutdown.

### Real-Time Communication
- Redis Pub/Sub for publishing processed event updates.
- Socket.IO integration for real-time dashboard communication.
- Live event monitoring without manual page refreshes.

### Analytics Dashboard
- Overview dashboard with key event metrics.
- Event Explorer for browsing recorded events.
- Analytics with date-based filters.
- Event trends and distribution visualizations.
- Live Monitor for observing real-time activity.
- Settings section.

### System Monitoring
- API health monitoring.
- MongoDB connection status.
- Redis connection status.
- Background worker heartbeat monitoring.
- Centralized health-check endpoint.

## 🛠 Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, Vite |
| UI & Styling | Bootstrap 5, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Queue | Redis |
| Real-Time Communication | Socket.IO, Redis Pub/Sub |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## 📂 Project Structure

```text
event-tracking-system/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── LiveMonitor.jsx
│   │   ├── LiveMonitor.css
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── app.js
│   │   ├── worker.js
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

*The structure above highlights the main application directories and entry points.*

## ⚙️ Run Locally

### Prerequisites

Make sure you have installed:

- Node.js and npm
- MongoDB or a MongoDB Atlas account
- Redis server or Redis Cloud account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/chandugithubui/chandugithubui-event-tracking-system.git

cd chandugithubui-event-tracking-system
```

### 2. Configure the Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory and configure your MongoDB and Redis connection details.

Add the environment variables required by your backend configuration. Do not commit your `.env` file or expose credentials.

### 3. Start the Backend API

Open a terminal:

```bash
cd server
npm run dev
```

### 4. Start the Background Worker

Open a second terminal:

```bash
cd server
npm run worker
```

The worker runs separately from the API server and processes queued events.

### 5. Configure and Start the Frontend

Open a third terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api/events
VITE_SOCKET_URL=http://localhost:5000
```

Start the React development server:

```bash
npm run dev
```

The frontend will be available at the local URL displayed by Vite, usually:

```text
http://localhost:5173
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/events` | Submit a new event for asynchronous processing |
| GET | `/api/events` | Retrieve recorded events |
| GET | `/api/health` | Check API, MongoDB, Redis and worker health |

### Example: Submit an Event

**POST** `/api/events`

```json
{
  "eventType": "page_view",
  "page": "/home",
  "userId": "user_123"
}
```

The API queues the event for background processing and returns an accepted response.

*The example illustrates the event submission flow; additional fields may depend on the backend validation rules.*

## 📊 System Health Monitoring

EventFlow provides a health-check endpoint:

```text
GET /api/health
```

It reports the status of:

- API server
- MongoDB connection
- Redis connection
- Background worker heartbeat

This helps verify whether the core services are available.

## ☁️ Deployment

The application is deployed using:

| Service | Platform |
|---|---|
| React Frontend | Vercel |
| Node.js API | Render |
| Background Worker | Render |
| Database | MongoDB Atlas |
| Redis Queue & Pub/Sub | Redis Cloud |

The frontend communicates with the deployed backend using environment variables. The API and worker connect to the same MongoDB and Redis infrastructure.

## 💡 Key Concepts Demonstrated

This project demonstrates practical implementation of:

- Event-driven architecture
- Asynchronous processing
- Redis queues and Pub/Sub
- Background worker services
- REST API development
- Real-time communication with Socket.IO
- MongoDB data persistence
- Worker health monitoring and recovery
- Frontend and backend deployment

## 🔮 Future Improvements

- Docker and Docker Compose support.
- Automated testing with unit and integration tests.
- Advanced observability and centralized logging.
- Role-based dashboard access.
- Advanced analytics and event filtering.

## 👨‍💻 Author

**Chandan Narayan Sahoo**

React.js Frontend Developer | JavaScript | MERN Stack

- **GitHub:** [chandugithubui](https://github.com/chandugithubui)
- **LinkedIn:** [Chandan Sahoo](https://linkedin.com/in/chandansahoo7978)

---

⭐ If you find this project useful, consider giving it a star!