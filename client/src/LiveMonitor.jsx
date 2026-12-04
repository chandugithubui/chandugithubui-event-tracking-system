
import { useCallback, useEffect, useMemo, useState } from "react";
import "./LiveMonitor.css";

function LiveMonitor({
    events = [],
    loading = false,
    onRefresh,
    socketStatus = "Connecting",
}) {
    const [lastUpdated, setLastUpdated] = useState(new Date());
    const [autoRefresh, setAutoRefresh] = useState(true);

    // Infrastructure health state
    const [health, setHealth] = useState({
        api: "Checking",
        mongodb: "Checking",
        redis: "Checking",
        worker: "Checking",
    });

    const [healthError, setHealthError] = useState(false);

    // Fetch actual backend infrastructure health
    const fetchHealth = useCallback(async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/health"
            );

            const data = await response.json();

            if (!response.ok && !data.services) {
                throw new Error(data.message || "Health check failed");
            }

            setHealth({
                api: data.services?.api || "Unknown",
                mongodb: data.services?.mongodb || "Unknown",
                redis: data.services?.redis || "Unknown",
                worker: data.services?.worker || "Unknown",
            });

            setHealthError(false);
            setLastUpdated(new Date());

        } catch (error) {
            console.error("Health Check Error:", error);

            setHealth({
                api: "Unavailable",
                mongodb: "Unknown",
                redis: "Unknown",
                worker: "Unknown",
            });

            setHealthError(true);
        }
    }, []);

    // Automatically check infrastructure health every 5 seconds
    useEffect(() => {
        fetchHealth();

        if (!autoRefresh) return;

        const healthTimer = setInterval(fetchHealth, 5000);

        return () => clearInterval(healthTimer);
    }, [autoRefresh, fetchHealth]);

    // Events are maintained centrally by App.jsx
    // Socket.IO updates the shared events state in real time
    const allEvents = events;

    // Sort events by latest date
    const sortedEvents = useMemo(
        () =>
            [...allEvents].sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime()
            ),
        [allEvents]
    );

    // Processed events
    const processedEvents = allEvents.filter((event) =>
        ["processed", "completed"].includes(
            (event.status || "").toLowerCase()
        )
    );

    // Pending events
    const pendingEvents = allEvents.filter(
        (event) =>
            !["processed", "completed", "failed"].includes(
                (event.status || "").toLowerCase()
            )
    );

    // Failed events
    const failedEvents = allEvents.filter(
        (event) => (event.status || "").toLowerCase() === "failed"
    );

    // Events received in the last 60 seconds
    const lastMinuteEvents = allEvents.filter((event) => {
        const createdAt = new Date(event.createdAt).getTime();

        return (
            Number.isFinite(createdAt) &&
            Date.now() - createdAt <= 60000 &&
            createdAt <= Date.now()
        );
    });

    // Event status styling
    const statusClass = (status) => {
        const value = (status || "pending").toLowerCase();

        if (["processed", "completed"].includes(value)) return "processed";
        if (value === "failed") return "failed";

        return "pending";
    };

    // Format date and time
    const formatTime = (date) =>
        date
            ? new Date(date).toLocaleString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
            })
            : "—";

    // Manual refresh
    const refresh = async () => {
        await Promise.all([
            onRefresh?.(),
            fetchHealth(),
        ]);

        setLastUpdated(new Date());
    };

    // Infrastructure status styling
    const healthStatusClass = (status, expectedStatus) =>
        status === expectedStatus ? "connected" : "unknown";

    return (
        <section className="live-monitor-page">

            {/* Page Heading */}
            <div className="live-monitor-heading">
                <div>
                    <div className="live-title-row">
                        <h1>Live Monitor</h1>

                        <span className="live-status-pill">
                            <span />
                            MONITORING
                        </span>
                    </div>

                    <p>
                        Monitor incoming events and processing activity across
                        your EventFlow system.
                    </p>
                </div>

                <div className="live-monitor-actions">
                    <label className="live-auto-toggle">
                        <input
                            type="checkbox"
                            checked={autoRefresh}
                            onChange={(e) =>
                                setAutoRefresh(e.target.checked)
                            }
                        />

                        Auto health checks
                    </label>

                    <button onClick={refresh} disabled={loading}>
                        ↻ {loading ? "Refreshing..." : "Refresh"}
                    </button>
                </div>
            </div>

            {/* Connection and Last Updated */}
            <div className="live-last-updated">
                Last checked: {formatTime(lastUpdated)}

                <span>
                    {" "}· Socket.IO:{" "}
                    <strong
                        style={{
                            color: socketStatus === "Connected"
                                ? "#16a34a"
                                : "#dc2626",
                        }}
                    >
                        {socketStatus}
                    </strong>
                </span>

                <span>
                    {" "}· {autoRefresh
                        ? "5-second health checks enabled"
                        : "Automatic health checks paused"}
                </span>
            </div>

            {/* Statistics Cards */}
            <div className="live-stats-grid">

                <article className="live-stat-card">
                    <div className="live-stat-top">
                        <span>Events / Minute</span>
                        <span className="live-stat-icon purple">↗</span>
                    </div>

                    <strong>{lastMinuteEvents.length}</strong>

                    <small>Events received in the last 60 seconds</small>
                </article>

                <article className="live-stat-card">
                    <div className="live-stat-top">
                        <span>Processed Events</span>
                        <span className="live-stat-icon green">✓</span>
                    </div>

                    <strong>{processedEvents.length}</strong>

                    <small>Successfully processed records</small>
                </article>

                <article className="live-stat-card">
                    <div className="live-stat-top">
                        <span>Pending Events</span>
                        <span className="live-stat-icon orange">◷</span>
                    </div>

                    <strong>{pendingEvents.length}</strong>

                    <small>Events not yet marked processed or failed</small>
                </article>

                <article className="live-stat-card">
                    <div className="live-stat-top">
                        <span>Failed Events</span>
                        <span className="live-stat-icon red">!</span>
                    </div>

                    <strong>{failedEvents.length}</strong>

                    <small>Records marked as failed</small>
                </article>

            </div>

            {/* Main Monitor Content */}
            <div className="live-monitor-main">

                {/* Live Event Stream */}
                <section className="live-stream-panel">

                    <div className="live-panel-heading">
                        <div>
                            <h3>Live Event Stream</h3>
                            <p>Latest events received by the application</p>
                        </div>

                        <span className="live-event-count">
                            {allEvents.length} total records
                        </span>
                    </div>

                    <div className="live-stream-list">

                        {sortedEvents.length === 0 ? (
                            <div className="live-empty">
                                {loading
                                    ? "Loading events..."
                                    : "No events recorded yet."}
                            </div>
                        ) : (
                            sortedEvents.slice(0, 20).map((event, index) => (
                                <article
                                    className="live-stream-item"
                                    key={event._id || event.id || index}
                                >
                                    <div className="live-stream-marker">
                                        <span />
                                    </div>

                                    <div className="live-stream-info">

                                        <div className="live-stream-title">
                                            <strong>
                                                {event.type || "Unknown event"}
                                            </strong>

                                            <span
                                                className={`live-event-status ${statusClass(event.status)}`}
                                            >
                                                {event.status || "Pending"}
                                            </span>
                                        </div>

                                        <p>
                                            {Object.entries(event.metadata || {})
                                                .map(
                                                    ([key, value]) =>
                                                        `${key}: ${value}`
                                                )
                                                .join(" · ") ||
                                                "No metadata available"}
                                        </p>

                                        <small>
                                            {formatTime(event.createdAt)}
                                        </small>

                                    </div>
                                </article>
                            ))
                        )}

                    </div>
                </section>

                {/* Infrastructure Health */}
                <aside className="live-health-panel">

                    <div className="live-panel-heading">
                        <div>
                            <h3>Infrastructure Health</h3>
                            <p>Monitoring integration status</p>
                        </div>
                    </div>

                    {/* Event API Health */}
                    <div className="live-health-item">
                        <div>
                            <strong>Event API</strong>
                            <small>Backend API availability</small>
                        </div>

                        <span
                            className={`live-health-tag ${healthStatusClass(
                                health.api,
                                "Running"
                            )}`}
                        >
                            {health.api}
                        </span>
                    </div>

                    {/* MongoDB Health */}
                    <div className="live-health-item">
                        <div>
                            <strong>MongoDB</strong>
                            <small>Database connection</small>
                        </div>

                        <span
                            className={`live-health-tag ${healthStatusClass(
                                health.mongodb,
                                "Connected"
                            )}`}
                        >
                            {health.mongodb}
                        </span>
                    </div>

                    {/* Redis Health */}
                    <div className="live-health-item">
                        <div>
                            <strong>Redis</strong>
                            <small>Queue connection</small>
                        </div>

                        <span
                            className={`live-health-tag ${healthStatusClass(
                                health.redis,
                                "Connected"
                            )}`}
                        >
                            {health.redis}
                        </span>
                    </div>

                    {/* Background Worker Health */}
                    <div className="live-health-item">
                        <div>
                            <strong>Background Worker</strong>
                            <small>Redis heartbeat monitoring</small>
                        </div>

                        <span
                            className={`live-health-tag ${healthStatusClass(
                                health.worker,
                                "Running"
                            )}`}
                        >
                            {health.worker}
                        </span>
                    </div>

                    {/* Health Information */}
                    <div className="live-health-note">
                        {healthError
                            ? "Unable to reach the backend health endpoint. Check whether the server is running."
                            : "Infrastructure statuses are retrieved from the backend health endpoint. Worker availability is verified using its Redis heartbeat."}
                    </div>

                    {/* Processing Summary */}
                    <div className="live-processing-summary">
                        <h4>Processing Summary</h4>

                        <div>
                            <span>Processed</span>
                            <strong>{processedEvents.length}</strong>
                        </div>

                        <div>
                            <span>Pending</span>
                            <strong>{pendingEvents.length}</strong>
                        </div>

                        <div>
                            <span>Failed</span>
                            <strong>{failedEvents.length}</strong>
                        </div>
                    </div>

                </aside>
            </div>

            {/* Footer */}
            <footer className="live-monitor-footer">
                EventFlow Live Monitor · Real-time updates powered by Socket.IO
            </footer>

        </section>
    );
}

export default LiveMonitor;
