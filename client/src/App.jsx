import { io } from "socket.io-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import "./App.css";
import LiveMonitor from "./LiveMonitor";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/events";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

function Icon({ name, size = 21 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    events: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="3.5" cy="6" r=".7" /><circle cx="3.5" cy="12" r=".7" /><circle cx="3.5" cy="18" r=".7" /></>,
    analytics: <><path d="M4 19V10h4v9M10 19V5h4v14M16 19v-7h4v7" /><path d="M2 21h20" /></>,
    monitor: <><path d="M3 12h4l3-8 4 16 3-8h4" /><path d="M2 21h20" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.6-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
    click: <><path d="M5 3v13l4-4 3 7 3-1-3-7h6L5 3Z" /><path d="M18 3v3M21 6h-3" /></>,
    scroll: <><rect x="8" y="2" width="8" height="20" rx="4" /><path d="M12 6v5m0 3v.1" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    check: <><path d="m5 12 4 4L19 6" /></>,
    chart: <><path d="M4 19V9h4v10M10 19V4h4v15M16 19v-7h4v7" /></>,
  };

  return <svg {...common}>{paths[name] || paths.overview}</svg>;
}

function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("all");
  const [activeNav, setActiveNav] = useState("Overview");
  const [explorerSearch, setExplorerSearch] = useState("");
  const [explorerType, setExplorerType] = useState("all");
  const [explorerStatus, setExplorerStatus] = useState("all");
  const [explorerFrom, setExplorerFrom] = useState("");
  const [explorerTo, setExplorerTo] = useState("");
  const [explorerPage, setExplorerPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [analyticsPeriod, setAnalyticsPeriod] = useState("all");
  const [trendGranularity, setTrendGranularity] = useState("daily");
  const [socketStatus, setSocketStatus] = useState("Connecting");

  const [theme, setTheme] = useState(
    () => localStorage.getItem("eventflow-theme") || "light"
  );

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef(null);

  const fetchEvents = useCallback(async (showToast = false) => {
    try {
      setLoading(true);

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to fetch events");
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch events");
      }

      setEvents(data.data || []);

      if (showToast) toast.success("Dashboard data updated");
    } catch (error) {
      toast.error("Failed to fetch events");
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  const sendEvent = async () => {
    try {
      setSending(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "click",
          metadata: {
            button: "Test Button",
            page: "home",
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Event submission failed");
      }

      toast.success("Event added to Redis queue!");

    } catch (error) {
      toast.error("Failed to send event");
      console.error(error);
    } finally {
      setSending(false);
    }
  };

  // Track genuine user scroll activity
  useEffect(() => {
    const sentMilestones = new Set();

    const handleScroll = () => {
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;

      if (scrollableHeight <= 0) return;

      const scrollPercentage = Math.round(
        (window.scrollY / scrollableHeight) * 100
      );

      const milestones = [25, 50, 75, 100];

      milestones.forEach((milestone) => {
        if (
          scrollPercentage >= milestone &&
          !sentMilestones.has(milestone)
        ) {
          sentMilestones.add(milestone);

          fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "scroll",
              metadata: {
                page: window.location.pathname,
                scrollPercentage: milestone,
              },
            }),
          }).catch((error) => {
            console.error("Scroll event submission failed:", error);
          });
        }
      });
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Global Socket.IO connection for real-time event updates
  useEffect(() => {
    const socket = io(SOCKET_URL);

    socket.on("connect", () => {
      console.log("Socket.IO connected:", socket.id);
      setSocketStatus("Connected");
    });

    socket.on("disconnect", () => {
      console.log("Socket.IO disconnected");
      setSocketStatus("Disconnected");
    });

    socket.on("connect_error", (error) => {
      console.error("Socket.IO connection error:", error.message);
      setSocketStatus("Disconnected");
    });

    socket.on("event:processed", (eventData) => {
      console.log("Real-time event received:", eventData);

      setEvents((currentEvents) => [
        eventData,
        ...currentEvents.filter(
          (event) => event._id !== eventData._id
        ),
      ]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Save theme preference
  useEffect(() => {
    localStorage.setItem("eventflow-theme", theme);
  }, [theme]);

  // Keyboard shortcut: Ctrl + K
  useEffect(() => {
    const handleShortcut = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }

      if (e.key === "Escape") {
        setNotificationOpen(false);
        setProfileOpen(false);
        searchInputRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  // Toggle appearance
  const toggleTheme = () => {
    setTheme((current) =>
      current === "light" ? "dark" : "light"
    );
  };

  const filteredEvents = useMemo(() => {
    const now = Date.now();
    const days = period === "7" ? 7 : period === "30" ? 30 : null;

    return events.filter((event) => {
      const eventDate = new Date(event.createdAt).getTime();

      const matchesPeriod =
        !days || (Number.isFinite(eventDate) && now - eventDate <= days * 86400000 && eventDate <= now);

      const metadata = JSON.stringify(event.metadata || {}).toLowerCase();

      const matchesSearch =
        !search ||
        event.type?.toLowerCase().includes(search.toLowerCase()) ||
        metadata.includes(search.toLowerCase());

      return matchesPeriod && matchesSearch;
    });
  }, [events, period, search]);

  const totalEvents = filteredEvents.length;
  const clickEvents = filteredEvents.filter((e) => e.type === "click").length;
  const scrollEvents = filteredEvents.filter((e) => e.type === "scroll").length;
  const pendingEvents = filteredEvents.filter(
    (e) => !["processed", "completed"].includes((e.status || "").toLowerCase())
  ).length;

  const chartData = useMemo(() => {
    const sorted = [...filteredEvents].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );

    if (!sorted.length) return [];

    const groups = new Map();

    sorted.forEach((event) => {
      const date = new Date(event.createdAt);
      const key = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      groups.set(key, (groups.get(key) || 0) + 1);
    });

    return [...groups.entries()].slice(-7).map(([label, count]) => ({
      label,
      count,
    }));
  }, [filteredEvents]);

  const chartPoints = useMemo(() => {
    if (!chartData.length) return "";

    const max = Math.max(...chartData.map((d) => d.count), 1);
    const width = 700;
    const height = 155;

    return chartData
      .map((point, index) => {
        const x = chartData.length === 1
          ? width / 2
          : (index / (chartData.length - 1)) * width;

        const y = height - (point.count / (max + 1)) * height;

        return `${x},${y}`;
      })
      .join(" ");
  }, [chartData]);

  const chartMax = Math.max(...chartData.map((d) => d.count), 1);

  const eventPercentage = totalEvents
    ? (clickEvents / totalEvents) * 100
    : 0;

  const recentEvents = [...filteredEvents]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  const analyticsEvents = useMemo(() => {
    const validEvents = events.filter((event) => {
      const date = new Date(event.createdAt);
      return !Number.isNaN(date.getTime());
    });

    const now = new Date();

    const rangeDays =
      analyticsPeriod === "7"
        ? 7
        : analyticsPeriod === "30"
          ? 30
          : analyticsPeriod === "90"
            ? 90
            : null;

    if (!rangeDays) {
      return validEvents;
    }

    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (rangeDays - 1));

    return validEvents.filter((event) => {
      const date = new Date(event.createdAt);
      return date >= start && date <= now;
    });
  }, [events, analyticsPeriod]);

  const analyticsProcessed = analyticsEvents.filter((event) =>
    ["processed", "completed"].includes((event.status || "").toLowerCase())
  ).length;
  const analyticsClicks = analyticsEvents.filter((event) => (event.type || "").toLowerCase() === "click").length;
  const analyticsScrolls = analyticsEvents.filter((event) => (event.type || "").toLowerCase() === "scroll").length;
  const analyticsClickRate = analyticsEvents.length ? (analyticsClicks / analyticsEvents.length) * 100 : 0;
  const analyticsProcessingRate = analyticsEvents.length ? (analyticsProcessed / analyticsEvents.length) * 100 : 0;

  const analyticsTrend = useMemo(() => {
    const validDates = analyticsEvents
      .map((event) => new Date(event.createdAt))
      .filter((date) => !Number.isNaN(date.getTime()));
    if (!validDates.length) return [];

    const now = new Date();
    const bucketMap = new Map();
    const makeKey = (date) => {
      const d = new Date(date);
      if (trendGranularity === "monthly") return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (trendGranularity === "weekly") {
        const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const weekday = (day.getDay() + 6) % 7;
        day.setDate(day.getDate() - weekday);
        return `week-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
      }
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    analyticsEvents.forEach((event) => {
      const date = new Date(event.createdAt);
      if (Number.isNaN(date.getTime())) return;
      const key = makeKey(date);
      bucketMap.set(key, (bucketMap.get(key) || 0) + 1);
    });

    let keys = [...bucketMap.keys()].sort();
    if (trendGranularity === "daily") keys = keys.slice(-14);
    if (trendGranularity === "weekly") keys = keys.slice(-12);
    if (trendGranularity === "monthly") keys = keys.slice(-12);
    return keys.map((key) => {
      let date;
      if (key.startsWith("week-")) date = new Date(key.slice(5) + "T00:00:00");
      else if (key.length === 7) date = new Date(key + "-01T00:00:00");
      else date = new Date(key + "T00:00:00");
      const label = trendGranularity === "monthly"
        ? date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" })
        : trendGranularity === "weekly"
          ? `Week ${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
          : date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      return { key, label, count: bucketMap.get(key) || 0 };
    });
  }, [analyticsEvents, trendGranularity]);

  const analyticsTypeBreakdown = useMemo(() => {
    const counts = new Map();
    analyticsEvents.forEach((event) => {
      const type = (event.type || "unknown").toLowerCase();
      counts.set(type, (counts.get(type) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [analyticsEvents]);

  const analyticsTopPages = useMemo(() => {
    const counts = new Map();
    analyticsEvents.forEach((event) => {
      const page = String(event.metadata?.page || "Unspecified page");
      counts.set(page, (counts.get(page) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [analyticsEvents]);

  const analyticsMaxTrend = Math.max(1, ...analyticsTrend.map((item) => item.count));
  const analyticsTrendPoints = analyticsTrend.map((item, index) => {
    const x = analyticsTrend.length <= 1 ? 350 : (index / (analyticsTrend.length - 1)) * 700;
    const y = 165 - (item.count / (analyticsMaxTrend + 1)) * 145;
    return `${x},${y}`;
  }).join(" ");

  const navItems = [
    { name: "Overview", icon: "overview" },
    { name: "Event Explorer", icon: "events" },
    { name: "Analytics", icon: "analytics" },
    { name: "Live Monitor", icon: "monitor" },
    { name: "Settings", icon: "settings" },
  ];

  const explorerEvents = useMemo(() => {
    const query = explorerSearch.trim().toLowerCase();

    return [...events]
      .filter((event) => {
        const eventType = (event.type || "unknown").toLowerCase();
        const eventStatus = (event.status || "pending").toLowerCase();
        const metadata = JSON.stringify(event.metadata || {}).toLowerCase();
        const createdAt = new Date(event.createdAt);
        const dateKey = Number.isNaN(createdAt.getTime())
          ? ""
          : `${createdAt.getFullYear()}-${String(createdAt.getMonth() + 1).padStart(2, "0")}-${String(createdAt.getDate()).padStart(2, "0")}`;

        const matchesQuery =
          !query || eventType.includes(query) || eventStatus.includes(query) || metadata.includes(query);
        const matchesType = explorerType === "all" || eventType === explorerType;
        const matchesStatus =
          explorerStatus === "all" ||
          (explorerStatus === "processed"
            ? ["processed", "completed"].includes(eventStatus)
            : !["processed", "completed"].includes(eventStatus));
        const matchesFrom = !explorerFrom || (dateKey && dateKey >= explorerFrom);
        const matchesTo = !explorerTo || (dateKey && dateKey <= explorerTo);

        return matchesQuery && matchesType && matchesStatus && matchesFrom && matchesTo;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [events, explorerSearch, explorerType, explorerStatus, explorerFrom, explorerTo]);

  const explorerPageSize = 10;
  const explorerTotalPages = Math.max(1, Math.ceil(explorerEvents.length / explorerPageSize));
  const explorerCurrentPage = Math.min(explorerPage, explorerTotalPages);
  const explorerPageEvents = explorerEvents.slice(
    (explorerCurrentPage - 1) * explorerPageSize,
    explorerCurrentPage * explorerPageSize
  );

  const exportExplorerCsv = () => {
    const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Event ID", "Type", "Status", "Metadata", "Created At"],
      ...explorerEvents.map((event) => [
        event._id || event.id || "",
        event.type || "unknown",
        event.status || "pending",
        JSON.stringify(event.metadata || {}),
        event.createdAt ? new Date(event.createdAt).toISOString() : "",
      ]),
    ];
    const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `eventflow-events-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${explorerEvents.length} events`);
  };

  const resetExplorerFilters = () => {
    setExplorerSearch("");
    setExplorerType("all");
    setExplorerStatus("all");
    setExplorerFrom("");
    setExplorerTo("");
    setExplorerPage(1);
  };

  const handleNavigation = (name) => {
    setActiveNav(name);

    if (name === "Overview") {
      setSearch("");
      setPeriod("all");
    } else if (name === "Event Explorer") {
      setExplorerPage(1);
    } else if (name === "Analytics") {
      setSearch("");
    } else if (name === "Live Monitor") {
      // Events are already updated through Socket.IO.
    } else if (name === "Settings") {
      setSearch("");
    }
  };

  return (
    <div className={`app-layout ${theme === "dark" ? "dark-theme" : ""}`}>
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Icon name="analytics" size={30} />
          </div>
          <div>
            <h2>EventFlow</h2>
            <span>Analytics</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${activeNav === item.name ? "active" : ""}`}
              onClick={() => handleNavigation(item.name)}
            >
              <Icon name={item.icon} size={21} />
              <span>{item.name}</span>
              {item.name === "Live Monitor" && (
                <span className="live-indicator" />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-project-icon">
            <Icon name="layers" size={25} />
          </div>
          <div>
            <strong>EventFlow</strong>
            <p>Track, process and analyze user events in real time.</p>
          </div>
        </div>

        <div className="sidebar-footer">
          Built with React + Node + Redis
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        {/* Topbar */}
        <header className="topbar">
          <div className="global-search">
            <Icon name="search" size={19} />
            <input
              ref={searchInputRef}
              placeholder="Search events, pages, or metadata..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="shortcut">Ctrl + K</span>
          </div>

          <div className="topbar-actions">
            {/* Notifications */}
            <div className="dropdown-wrapper">
              <button
                className="icon-button"
                title="Notifications"
                aria-label="Open notifications"
                aria-expanded={notificationOpen}
                onClick={() => {
                  setNotificationOpen((open) => !open);
                  setProfileOpen(false);
                }}
              >
                <Icon name="bell" />
                {pendingEvents > 0 && <span className="notification-dot" />}
              </button>

              {notificationOpen && (
                <div className="dropdown-panel notification-panel">
                  <h4>Notifications</h4>
                  {pendingEvents > 0 ? (
                    <p>{pendingEvents} events are waiting for processing.</p>
                  ) : (
                    <p>You are all caught up. Your event queue is clear.</p>
                  )}
                  <small>Total recorded events: {totalEvents}</small>
                  <button onClick={() => setNotificationOpen(false)}>
                    Close
                  </button>
                </div>
              )}
            </div>

            {/* Theme toggle */}
            <button
              className="icon-button theme-toggle"
              title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
              aria-label="Toggle appearance"
              onClick={toggleTheme}
            >
              <Icon name={theme === "light" ? "moon" : "sun"} />
            </button>

            {/* Profile menu */}
            <div className="dropdown-wrapper">
              <button
                className="profile profile-trigger"
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setNotificationOpen(false);
                }}
              >
                <div className="avatar">CS</div>
                <strong>Chandan Sahoo</strong>
                <Icon name="chevron" size={16} />
              </button>

              {profileOpen && (
                <div className="dropdown-panel profile-panel">
                  <div className="profile-details">
                    <strong>Chandan Sahoo</strong>
                    <small>EventFlow Administrator</small>
                  </div>
                  <hr />
                  <button
                    onClick={() => {
                      fetchEvents(true);
                      setProfileOpen(false);
                    }}
                  >
                    <Icon name="refresh" size={16} />
                    Refresh Dashboard
                  </button>
                  <button
                    onClick={() => {
                      toggleTheme();
                      setProfileOpen(false);
                    }}
                  >
                    <Icon name={theme === "light" ? "moon" : "sun"} size={16} />
                    Switch Appearance
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dashboard */}
        <div className={`dashboard-content ${["Event Explorer", "Analytics", "Live Monitor", "Settings"].includes(activeNav) ? "dashboard-hidden" : ""}`}>
          <section className="welcome-section">
            <div>
              <h1>Hello, Chandan <span>👋</span></h1>
              <p>Monitor, analyze, and manage user events in real time.</p>
            </div>

            <div className="welcome-actions">
              <div className="period-select">
                <Icon name="calendar" size={18} />
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                >
                  <option value="all">All Events</option>
                  <option value="7">Last 7 Days</option>
                  <option value="30">Last 30 Days</option>
                </select>
                <Icon name="chevron" size={16} />
              </div>

              <button
                className="primary-button"
                onClick={sendEvent}
                disabled={sending}
              >
                <Icon name="plus" size={20} />
                {sending ? "Sending..." : "Send Test Event"}
              </button>
            </div>
          </section>

          {/* KPI cards */}
          <section className="stats-grid">
            <div className="stat-card purple-stat">
              <div className="stat-icon">
                <Icon name="layers" size={28} />
              </div>
              <div className="stat-info">
                <span>Total Events</span>
                <h2>{totalEvents}</h2>
                <small>All recorded events</small>
              </div>
            </div>

            <div className="stat-card green-stat">
              <div className="stat-icon">
                <Icon name="click" size={28} />
              </div>
              <div className="stat-info">
                <span>Click Events</span>
                <h2>{clickEvents}</h2>
                <small>Click interactions</small>
              </div>
            </div>

            <div className="stat-card orange-stat">
              <div className="stat-icon">
                <Icon name="scroll" size={28} />
              </div>
              <div className="stat-info">
                <span>Scroll Events</span>
                <h2>{scrollEvents}</h2>
                <small>Scroll interactions</small>
              </div>
            </div>

            <div className="stat-card blue-stat">
              <div className="stat-icon">
                <Icon name="clock" size={28} />
              </div>
              <div className="stat-info">
                <span>Pending Events</span>
                <h2>{pendingEvents}</h2>
                <small>
                  {pendingEvents === 0
                    ? "✓ Queue is clear"
                    : "Events awaiting processing"}
                </small>
              </div>
            </div>
          </section>

          {/* Charts */}
          <section className="charts-grid" id="analytics">
            <div className="panel trend-panel">
              <div className="panel-header">
                <div className="panel-title">
                  <div className="panel-heading-icon">
                    <Icon name="chart" size={25} />
                  </div>
                  <div>
                    <h3>Event Trends</h3>
                    <p>Number of events over time</p>
                  </div>
                </div>
                <span className="chart-caption">Recorded activity</span>
              </div>

              <div className="trend-chart">
                {chartData.length === 0 ? (
                  <div className="empty-chart">No event data available yet</div>
                ) : (
                  <>
                    <div className="chart-y-labels">
                      {Array.from(
                        { length: 4 },
                        (_, i) => chartMax - Math.round((chartMax * i) / 3)
                      ).map((value, i) => (
                        <span key={i}>{value}</span>
                      ))}
                    </div>

                    <div className="chart-visual">
                      <svg
                        viewBox="0 0 700 190"
                        preserveAspectRatio="none"
                        role="img"
                        aria-label="Event activity trend chart"
                      >
                        <defs>
                          <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#6255f5" stopOpacity=".25" />
                            <stop offset="100%" stopColor="#6255f5" stopOpacity=".015" />
                          </linearGradient>
                        </defs>

                        {[15, 65, 115, 165].map((y) => (
                          <line
                            key={y}
                            x1="0"
                            y1={y}
                            x2="700"
                            y2={y}
                            stroke="#e7eaf2"
                            strokeWidth="1"
                          />
                        ))}

                        {chartData.length > 1 && (
                          <>
                            <polygon
                              points={`0,165 ${chartPoints} 700,165`}
                              fill="url(#trendFill)"
                            />
                            <polyline
                              points={chartPoints}
                              fill="none"
                              stroke="#6255f5"
                              strokeWidth="3"
                              strokeLinejoin="round"
                              strokeLinecap="round"
                              vectorEffect="non-scaling-stroke"
                            />
                          </>
                        )}

                        {chartData.map((point, i) => {
                          const x = chartData.length === 1
                            ? 350
                            : (i / (chartData.length - 1)) * 700;
                          const y = 165 - (point.count / (chartMax + 1)) * 155;

                          return (
                            <circle
                              key={point.label}
                              cx={x}
                              cy={y}
                              r="4"
                              fill="#fff"
                              stroke="#6255f5"
                              strokeWidth="2.5"
                              vectorEffect="non-scaling-stroke"
                            />
                          );
                        })}
                      </svg>

                      <div className="chart-x-labels">
                        {chartData.map((point) => (
                          <span key={point.label}>{point.label}</span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="panel distribution-panel">
              <div className="panel-header">
                <div className="panel-title">
                  <div className="panel-heading-icon">
                    <Icon name="chart" size={25} />
                  </div>
                  <div>
                    <h3>Event Distribution</h3>
                    <p>Events by type</p>
                  </div>
                </div>
              </div>

              <div className="distribution-content">
                <div
                  className="donut-chart"
                  style={{
                    background: `conic-gradient(#2874ed 0% ${eventPercentage}%, #ff922e ${eventPercentage}% 100%)`,
                  }}
                >
                  <div className="donut-inner">
                    <strong>{totalEvents}</strong>
                    <span>Events</span>
                  </div>
                </div>

                <div className="legend">
                  <div>
                    <span className="legend-dot click-dot" />
                    <span>Click Events</span>
                    <strong>{clickEvents}</strong>
                  </div>
                  <div>
                    <span className="legend-dot scroll-dot" />
                    <span>Scroll Events</span>
                    <strong>{scrollEvents}</strong>
                  </div>
                  <div className="legend-total">
                    <span>Total recorded</span>
                    <strong>{totalEvents}</strong>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Recent events */}
          <section className="panel recent-panel" id="recent-events">
            <div className="recent-header">
              <div className="panel-title">
                <div className="panel-heading-icon">
                  <Icon name="events" size={25} />
                </div>
                <div>
                  <h3>Recent Events</h3>
                  <p>Latest processed events from the system</p>
                </div>
              </div>

              <div className="table-actions">
                <div className="table-search">
                  <Icon name="search" size={18} />
                  <input
                    placeholder="Search events..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <button
                  className="refresh-button"
                  onClick={() => fetchEvents(true)}
                  disabled={loading}
                >
                  <Icon name="refresh" size={17} />
                  {loading ? "Loading..." : "Refresh"}
                </button>
              </div>
            </div>

            <div className="table-responsive">
              <table className="events-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Type</th>
                    <th>Metadata</th>
                    <th>Status</th>
                    <th>Created At</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && events.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">
                        Loading events...
                      </td>
                    </tr>
                  ) : recentEvents.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">
                        No events found. Send your first test event!
                      </td>
                    </tr>
                  ) : (
                    recentEvents.map((event, index) => (
                      <tr key={event._id}>
                        <td>{index + 1}</td>

                        <td>
                          <span className={`event-badge ${event.type}`}>
                            {event.type}
                          </span>
                        </td>

                        <td>
                          <div className="metadata-cell">
                            {Object.entries(event.metadata || {})
                              .slice(0, 3)
                              .map(([key, value]) => (
                                <span key={key}>
                                  <strong>{key}:</strong>{" "}
                                  {String(value)}
                                </span>
                              ))}
                          </div>
                        </td>

                        <td>
                          <span
                            className={`status-badge ${["processed", "completed"].includes(
                              (event.status || "").toLowerCase()
                            )
                              ? "processed"
                              : "pending"
                              }`}
                          >
                            <Icon name="check" size={14} />
                            {event.status || "Pending"}
                          </span>
                        </td>

                        <td className="date-cell">
                          {new Date(event.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Showing {recentEvents.length} of {totalEvents} events</span>
              <span>Powered by MongoDB + Redis</span>
            </div>
          </section>

          <footer className="dashboard-footer">
            <span>© 2026 EventFlow Analytics</span>
            <span>Built with React · Node.js · MongoDB · Redis Queue ⚡</span>
          </footer>
        </div>

        {activeNav === "Event Explorer" && (
          <section className="explorer-page">
            <div className="explorer-heading">
              <div>
                <h1>Event Explorer</h1>
                <p>Search, filter and inspect every event captured by EventFlow.</p>
              </div>
              <button className="primary-button explorer-export" onClick={exportExplorerCsv} disabled={!explorerEvents.length}>
                <Icon name="refresh" size={17} /> Export CSV
              </button>
            </div>

            <div className="explorer-summary-grid">
              <div className="explorer-summary-card"><span>Matching events</span><strong>{explorerEvents.length}</strong></div>
              <div className="explorer-summary-card"><span>Processed</span><strong>{explorerEvents.filter((event) => ["processed", "completed"].includes((event.status || "").toLowerCase())).length}</strong></div>
              <div className="explorer-summary-card"><span>Pending</span><strong>{explorerEvents.filter((event) => !["processed", "completed"].includes((event.status || "").toLowerCase())).length}</strong></div>
            </div>

            <div className="panel explorer-panel">
              <div className="explorer-toolbar">
                <div className="explorer-search">
                  <Icon name="search" size={18} />
                  <input
                    value={explorerSearch}
                    onChange={(event) => { setExplorerSearch(event.target.value); setExplorerPage(1); }}
                    placeholder="Search type, status or metadata..."
                    aria-label="Search events"
                  />
                </div>
                <select value={explorerType} onChange={(event) => { setExplorerType(event.target.value); setExplorerPage(1); }} aria-label="Filter by event type">
                  <option value="all">All event types</option>
                  {[...new Set(events.map((event) => (event.type || "unknown").toLowerCase()))].sort().map((type) => <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>)}
                </select>
                <select value={explorerStatus} onChange={(event) => { setExplorerStatus(event.target.value); setExplorerPage(1); }} aria-label="Filter by status">
                  <option value="all">All statuses</option>
                  <option value="processed">Processed</option>
                  <option value="pending">Pending</option>
                </select>
                <label className="explorer-date-filter"><span>From</span><input type="date" value={explorerFrom} onChange={(event) => { setExplorerFrom(event.target.value); setExplorerPage(1); }} /></label>
                <label className="explorer-date-filter"><span>To</span><input type="date" value={explorerTo} onChange={(event) => { setExplorerTo(event.target.value); setExplorerPage(1); }} /></label>
                <button className="explorer-reset" onClick={resetExplorerFilters}>Reset</button>
              </div>

              <div className="explorer-table-wrap">
                <table className="events-table explorer-table">
                  <thead><tr><th>Event</th><th>Type</th><th>Metadata</th><th>Status</th><th>Created At</th><th>Details</th></tr></thead>
                  <tbody>
                    {loading && events.length === 0 ? (
                      <tr><td colSpan="6" className="empty-state">Loading events...</td></tr>
                    ) : explorerPageEvents.length === 0 ? (
                      <tr><td colSpan="6" className="empty-state">No events match these filters. Try changing your search.</td></tr>
                    ) : explorerPageEvents.map((event, index) => {
                      const processed = ["processed", "completed"].includes((event.status || "").toLowerCase());
                      return (
                        <tr key={event._id || event.id || `${event.createdAt}-${index}`}>
                          <td><strong className="explorer-event-id">{String(event._id || event.id || `Event ${((explorerCurrentPage - 1) * explorerPageSize) + index + 1}`).slice(-10)}</strong></td>
                          <td><span className={`event-badge ${event.type || ""}`}>{event.type || "unknown"}</span></td>
                          <td><div className="metadata-cell">{Object.entries(event.metadata || {}).slice(0, 2).map(([key, value]) => <span key={key}><strong>{key}:</strong> {String(value)}</span>)}</div></td>
                          <td><span className={`status-badge ${processed ? "processed" : "pending"}`}>{processed ? "Processed" : (event.status || "Pending")}</span></td>
                          <td className="date-cell">{event.createdAt ? new Date(event.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                          <td><button className="view-event-button" onClick={() => setSelectedEvent(event)}>View details</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="explorer-pagination">
                <span>Showing {explorerEvents.length ? (explorerCurrentPage - 1) * explorerPageSize + 1 : 0}–{Math.min(explorerCurrentPage * explorerPageSize, explorerEvents.length)} of {explorerEvents.length} events</span>
                <div>
                  <button onClick={() => setExplorerPage((page) => Math.max(1, page - 1))} disabled={explorerCurrentPage === 1}>Previous</button>
                  <span>Page {explorerCurrentPage} of {explorerTotalPages}</span>
                  <button onClick={() => setExplorerPage((page) => Math.min(explorerTotalPages, page + 1))} disabled={explorerCurrentPage === explorerTotalPages}>Next</button>
                </div>
              </div>
            </div>
            <footer className="dashboard-footer"><span>© 2026 EventFlow Analytics</span><span>Event Explorer · MongoDB + Redis</span></footer>
          </section>
        )}

        {activeNav === "Analytics" && (
          <section className="analytics-page">
            <div className="analytics-heading">
              <div>
                <h1>Analytics</h1>
                <p>Understand event activity, processing performance and the pages users interact with.</p>
              </div>
              <label className="analytics-period-control">
                <Icon name="calendar" size={17} />
                <select value={analyticsPeriod} onChange={(event) => setAnalyticsPeriod(event.target.value)} aria-label="Analytics date range">
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                  <option value="all">All time</option>
                </select>
                <Icon name="chevron" size={15} />
              </label>
            </div>

            <div className="analytics-kpi-grid">
              <article className="analytics-kpi-card">
                <span className="analytics-kpi-icon purple"><Icon name="layers" size={22} /></span>
                <div><p>Total Events</p><strong>{analyticsEvents.length}</strong><small>Events in selected period</small></div>
              </article>
              <article className="analytics-kpi-card">
                <span className="analytics-kpi-icon green"><Icon name="click" size={22} /></span>
                <div><p>Click Rate</p><strong>{analyticsClickRate.toFixed(1)}%</strong><small>{analyticsClicks} click events</small></div>
              </article>
              <article className="analytics-kpi-card">
                <span className="analytics-kpi-icon orange"><Icon name="scroll" size={22} /></span>
                <div><p>Scroll Events</p><strong>{analyticsScrolls}</strong><small>{analyticsEvents.length ? ((analyticsScrolls / analyticsEvents.length) * 100).toFixed(1) : "0.0"}% of all events</small></div>
              </article>
              <article className="analytics-kpi-card">
                <span className="analytics-kpi-icon blue"><Icon name="check" size={22} /></span>
                <div><p>Processing Rate</p><strong>{analyticsProcessingRate.toFixed(1)}%</strong><small>{analyticsProcessed} successfully processed</small></div>
              </article>
            </div>

            <div className="analytics-main-grid">
              <section className="panel analytics-chart-panel">
                <div className="analytics-panel-heading">
                  <div><h3>Event Activity</h3><p>Recorded events across the selected period</p></div>
                  <div className="analytics-tabs" role="group" aria-label="Trend grouping">
                    {["daily", "weekly", "monthly"].map((item) => <button key={item} className={trendGranularity === item ? "active" : ""} onClick={() => setTrendGranularity(item)}>{item.charAt(0).toUpperCase() + item.slice(1)}</button>)}
                  </div>
                </div>
                {analyticsTrend.length === 0 ? <div className="analytics-empty">No events available for this period.</div> : (
                  <div className="analytics-line-chart">
                    <div className="analytics-y-labels"><span>{analyticsMaxTrend}</span><span>{Math.round(analyticsMaxTrend * .66)}</span><span>{Math.round(analyticsMaxTrend * .33)}</span><span>0</span></div>
                    <div className="analytics-svg-wrap">
                      <svg viewBox="0 0 700 190" preserveAspectRatio="none" role="img" aria-label="Event activity line chart">
                        <defs><linearGradient id="analyticsTrendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#6255f5" stopOpacity=".24" /><stop offset="100%" stopColor="#6255f5" stopOpacity=".015" /></linearGradient></defs>
                        {[20, 68, 116, 165].map((y) => <line key={y} x1="0" y1={y} x2="700" y2={y} className="analytics-grid-line" />)}
                        {analyticsTrend.length > 1 && <><polygon points={`0,165 ${analyticsTrendPoints} 700,165`} fill="url(#analyticsTrendFill)" /><polyline points={analyticsTrendPoints} fill="none" stroke="#6255f5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></>}
                        {analyticsTrend.map((point, index) => { const x = analyticsTrend.length <= 1 ? 350 : (index / (analyticsTrend.length - 1)) * 700; const y = 165 - (point.count / (analyticsMaxTrend + 1)) * 145; return <circle key={point.key} cx={x} cy={y} r="4" fill="var(--surface)" stroke="#6255f5" strokeWidth="2.5" vectorEffect="non-scaling-stroke"><title>{point.label}: {point.count} events</title></circle>; })}
                      </svg>
                      <div className="analytics-x-labels">{analyticsTrend.map((point) => <span key={point.key}>{point.label}</span>)}</div>
                    </div>
                  </div>
                )}
                <div className="analytics-chart-footnote">Based on {analyticsEvents.length} event records returned by the API.</div>
              </section>

              <section className="panel analytics-breakdown-panel">
                <div className="analytics-panel-heading"><div><h3>Event Breakdown</h3><p>Distribution by event type</p></div></div>
                {analyticsTypeBreakdown.length === 0 ? <div className="analytics-empty">No event types to display.</div> : <div className="analytics-breakdown-list">{analyticsTypeBreakdown.map(([type, count], index) => { const percentage = analyticsEvents.length ? (count / analyticsEvents.length) * 100 : 0; return <div className="analytics-breakdown-item" key={type}><div className="analytics-breakdown-label"><span><i className={`analytics-type-dot type-${index % 4}`} />{type}</span><strong>{count} <small>({percentage.toFixed(1)}%)</small></strong></div><div className="analytics-progress-track"><span className={`type-fill type-${index % 4}`} style={{ width: `${percentage}%` }} /></div></div>; })}</div>}
                <div className="analytics-breakdown-total"><span>Total recorded events</span><strong>{analyticsEvents.length}</strong></div>
              </section>
            </div>

            <div className="panel analytics-pages-panel">
              <div className="analytics-panel-heading"><div><h3>Top Pages</h3><p>Pages with the highest recorded event volume</p></div><span className="analytics-subtle-label">By event count</span></div>
              {analyticsTopPages.length === 0 ? <div className="analytics-empty">Page metadata is not available yet.</div> : <div className="analytics-pages-list">{analyticsTopPages.map(([page, count], index) => <div className="analytics-page-row" key={page}><span className="analytics-page-rank">{index + 1}</span><div className="analytics-page-name"><strong>{page}</strong><span>{count} {count === 1 ? "event" : "events"}</span></div><div className="analytics-page-bar"><span style={{ width: `${(count / analyticsTopPages[0][1]) * 100}%` }} /></div><strong className="analytics-page-count">{count}</strong></div>)}</div>}
            </div>

            <footer className="dashboard-footer"><span>© 2026 EventFlow Analytics</span><span>Analytics calculated from MongoDB event records · Redis Queue</span></footer>
          </section>
        )}

        {activeNav === "Live Monitor" && (
          <LiveMonitor
            events={events}
            loading={loading}
            socketStatus={socketStatus}
            onRefresh={() => fetchEvents(false)}
          />
        )}
        {activeNav === "Settings" && (
          <section className="settings-page">
            <div className="settings-heading">
              <h1>Settings</h1>
              <p>Manage your EventFlow dashboard preferences.</p>
            </div>

            <div className="settings-grid">
              <div className="panel settings-card">
                <div className="settings-card-heading">
                  <Icon name="overview" size={21} />
                  <div>
                    <h3>Profile</h3>
                    <p>Your dashboard profile information</p>
                  </div>
                </div>

                <div className="settings-profile">
                  <div className="settings-avatar">CS</div>
                  <div>
                    <strong>Chandan Sahoo</strong>
                    <span>EventFlow Dashboard User</span>
                  </div>
                </div>
              </div>

              <div className="panel settings-card">
                <div className="settings-card-heading">
                  <Icon name="settings" size={21} />
                  <div>
                    <h3>Appearance</h3>
                    <p>Customize your dashboard theme</p>
                  </div>
                </div>

                <div className="settings-option">
                  <div>
                    <strong>Dashboard Theme</strong>
                    <span>Switch between light and dark appearance</span>
                  </div>
                  <button
                    className="settings-theme-button"
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  >
                    Switch to {theme === "dark" ? "Light" : "Dark"}
                  </button>
                </div>
              </div>

              <div className="panel settings-card">
                <div className="settings-card-heading">
                  <Icon name="layers" size={21} />
                  <div>
                    <h3>Technology Stack</h3>
                    <p>Technologies powering EventFlow Analytics</p>
                  </div>
                </div>

                <div className="settings-tech-list">
                  {["React", "Vite", "Node.js", "Express.js", "MongoDB", "Redis Queue", "Socket.IO"].map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
              </div>

              <div className="panel settings-card">
                <div className="settings-card-heading">
                  <Icon name="overview" size={21} />
                  <div>
                    <h3>Application Information</h3>
                    <p>About this application</p>
                  </div>
                </div>

                <div className="settings-info-row">
                  <span>Application</span>
                  <strong>EventFlow Analytics</strong>
                </div>
                <div className="settings-info-row">
                  <span>Version</span>
                  <strong>1.0.0</strong>
                </div>
                <div className="settings-info-row">
                  <span>Platform</span>
                  <strong>MERN + Redis</strong>
                </div>
              </div>
            </div>
          </section>
        )}

        {selectedEvent && (
          <div className="event-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedEvent(null); }}>
            <div className="event-modal" role="dialog" aria-modal="true" aria-labelledby="event-modal-title">
              <div className="event-modal-header"><div><span>EVENT DETAILS</span><h2 id="event-modal-title">{selectedEvent.type || "Unknown"} event</h2></div><button onClick={() => setSelectedEvent(null)} aria-label="Close event details">×</button></div>
              <div className="event-detail-grid"><div><span>Event ID</span><strong>{selectedEvent._id || selectedEvent.id || "Not available"}</strong></div><div><span>Status</span><strong>{selectedEvent.status || "Pending"}</strong></div><div><span>Created At</span><strong>{selectedEvent.createdAt ? new Date(selectedEvent.createdAt).toLocaleString("en-IN") : "Not available"}</strong></div></div>
              <h3>Metadata</h3><pre>{JSON.stringify(selectedEvent.metadata || {}, null, 2)}</pre>
              <button className="primary-button modal-close-button" onClick={() => setSelectedEvent(null)}>Close details</button>
            </div>
          </div>
        )}
      </main>

      <ToastContainer position="top-right" autoClose={2000} />
    </div>
  );
}

export default App;
