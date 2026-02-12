import { useEffect, useState } from "react";

function App() {
  const [events, setEvents] = useState([]);
  const [allDatabaseEvents, setAllDatabaseEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dbLoading, setDbLoading] = useState(false);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:5000/api/events");
      const data = await response.json();
      setEvents(data);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDatabaseEvents = async () => {
    try {
      setDbLoading(true);
      const response = await fetch("http://localhost:5000/api/events");
      const data = await response.json();
      setAllDatabaseEvents(data);
      console.log("Database events fetched:", data);
    } catch (error) {
      console.error("Error fetching database events:", error);
    } finally {
      setDbLoading(false);
    }
  };

  const sendEvent = async () => {
    try {
      await fetch("http://localhost:5000/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          type: "click",
          metadata: {
            button: "Test Button",
            page: "home"
          }
        })
      });
      // Auto-refresh both tables after sending event
      await fetchEvents();
      await fetchDatabaseEvents();
    } catch (error) {
      console.error("Error sending event:", error);
    }
  };

  useEffect(() => {
    fetchEvents();
    fetchDatabaseEvents();
  }, []);

  return (
    <div style={styles.container}>
      {/* Left Side - Original Event Tracking */}
      <div style={styles.leftPanel}>
        <div style={styles.card}>
          <h1 style={styles.heading}>Event Tracking System</h1>

          <div style={{ marginBottom: "20px" }}>
            <button 
              style={styles.button} 
              onClick={sendEvent}
              disabled={loading}
            >
              {loading ? "Sending..." : "Test Button"}
            </button>

            <button 
              style={styles.refreshButton} 
              onClick={fetchEvents}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "Refresh Table"}
            </button>
          </div>

          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Type</th>
                  <th style={styles.th}>Metadata</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Created At</th>
                </tr>
              </thead>
              <tbody>
                {loading && events.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ ...styles.td, textAlign: "center" }}>
                      Loading...
                    </td>
                  </tr>
                ) : events.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ ...styles.td, textAlign: "center" }}>
                      No events found
                    </td>
                  </tr>
                ) : (
                  events.map((event) => (
                    <tr key={event._id} style={styles.tr}>
                      <td style={styles.td}>{event.type}</td>
                      <td style={styles.td}>
                        <div style={styles.metadataCell}>
                          {JSON.stringify(event.metadata, null, 2)}
                        </div>
                      </td>
                      <td style={styles.td}>
                        <span style={styles.statusBadge}>
                          {event.status || "N/A"}
                        </span>
                      </td>
                      <td style={styles.td}>
                        {new Date(event.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Right Side - Database View */}
      <div style={styles.rightPanel}>
        <div style={styles.card}>
          <div style={styles.headerRow}>
            <h2 style={styles.heading}>Database Records</h2>
            <button 
              style={{
                ...styles.refreshIconButton,
                ...(dbLoading ? styles.refreshIconButtonLoading : {})
              }} 
              onClick={fetchDatabaseEvents}
              disabled={dbLoading}
              title="Refresh Database"
            >
              <svg 
                width="20" 
                height="20" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2"
                style={dbLoading ? styles.spinAnimation : {}}
              >
                <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
              </svg>
            </button>
          </div>

          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>ID</th>
                  <th style={styles.th}>Type</th>
                  <th style={styles.th}>Metadata</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Created At</th>
                </tr>
              </thead>
              <tbody>
                {dbLoading && allDatabaseEvents.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ ...styles.td, textAlign: "center" }}>
                      Loading database records...
                    </td>
                  </tr>
                ) : allDatabaseEvents.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ ...styles.td, textAlign: "center" }}>
                      No records in database
                    </td>
                  </tr>
                ) : (
                  allDatabaseEvents.map((event) => (
                    <tr key={event._id} style={styles.tr}>
                      <td style={styles.td}>
                        <code style={styles.idCode}>
                          {event._id.slice(-8)}
                        </code>
                      </td>
                      <td style={styles.td}>
                        <span style={styles.typeBadge}>
                          {event.type}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <details style={styles.details}>
                          <summary style={styles.summary}>View Metadata</summary>
                          <pre style={styles.metadataJson}>
                            {JSON.stringify(event.metadata, null, 2)}
                          </pre>
                        </details>
                      </td>
                      <td style={styles.td}>
                        <span style={styles.statusBadge}>
                          {event.status || "N/A"}
                        </span>
                      </td>
                      <td style={styles.td}>
                        {new Date(event.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div style={styles.recordCount}>
            Total Records: {allDatabaseEvents.length}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    padding: "20px",
    gap: "20px"
  },
  leftPanel: {
    flex: "1",
    display: "flex",
    flexDirection: "column"
  },
  rightPanel: {
    flex: "1",
    display: "flex",
    flexDirection: "column"
  },
  card: {
    background: "#fff",
    padding: "30px",
    borderRadius: "15px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
    height: "100%",
    display: "flex",
    flexDirection: "column"
  },
  heading: {
    textAlign: "center",
    marginBottom: "20px",
    color: "#2c3e50",
    fontSize: "24px",
    fontWeight: "700"
  },
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px"
  },
  button: {
    padding: "12px 24px",
    marginRight: "10px",
    backgroundColor: "#4CAF50",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    transition: "all 0.3s ease",
    boxShadow: "0 4px 6px rgba(76, 175, 80, 0.3)"
  },
  refreshButton: {
    padding: "12px 24px",
    backgroundColor: "#2196F3",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
    transition: "all 0.3s ease",
    boxShadow: "0 4px 6px rgba(33, 150, 243, 0.3)"
  },
  refreshIconButton: {
    padding: "10px",
    backgroundColor: "#2196F3",
    color: "#fff",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.3s ease",
    boxShadow: "0 4px 6px rgba(33, 150, 243, 0.3)",
    width: "40px",
    height: "40px"
  },
  refreshIconButtonLoading: {
    opacity: "0.7",
    cursor: "not-allowed"
  },
  spinAnimation: {
    animation: "spin 1s linear infinite"
  },
  tableContainer: {
    flex: "1",
    overflowY: "auto",
    marginBottom: "15px",
    maxHeight: "calc(100vh - 250px)"
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "14px"
  },
  th: {
    padding: "12px",
    textAlign: "left",
    backgroundColor: "#f8f9fa",
    borderBottom: "2px solid #dee2e6",
    fontWeight: "600",
    color: "#495057",
    position: "sticky",
    top: 0,
    zIndex: 10
  },
  tr: {
    borderBottom: "1px solid #e9ecef",
    transition: "background-color 0.2s ease"
  },
  td: {
    padding: "12px",
    color: "#495057"
  },
  metadataCell: {
    maxWidth: "250px",
    overflow: "auto",
    fontSize: "12px",
    backgroundColor: "#f8f9fa",
    padding: "8px",
    borderRadius: "4px",
    fontFamily: "monospace"
  },
  details: {
    cursor: "pointer"
  },
  summary: {
    color: "#2196F3",
    fontWeight: "600",
    fontSize: "12px",
    cursor: "pointer"
  },
  metadataJson: {
    fontSize: "11px",
    backgroundColor: "#f8f9fa",
    padding: "8px",
    borderRadius: "4px",
    marginTop: "8px",
    overflow: "auto",
    maxHeight: "150px"
  },
  idCode: {
    backgroundColor: "#e9ecef",
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "12px",
    fontFamily: "monospace"
  },
  typeBadge: {
    backgroundColor: "#e3f2fd",
    color: "#1976d2",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "600"
  },
  statusBadge: {
    backgroundColor: "#e8f5e9",
    color: "#388e3c",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "12px",
    fontWeight: "600"
  },
  recordCount: {
    textAlign: "right",
    color: "#6c757d",
    fontSize: "13px",
    fontWeight: "600",
    paddingTop: "10px",
    borderTop: "1px solid #e9ecef"
  }
};

// Add CSS for spin animation
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
`;
document.head.appendChild(styleSheet);

export default App;