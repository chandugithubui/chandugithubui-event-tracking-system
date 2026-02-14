import { useEffect, useState } from "react";
import { ToastContainer, toast } from "react-toastify";

function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await fetch("http://localhost:5000/api/events");
      const data = await response.json();
      setEvents(data);
    } catch (error) {
      toast.error("Failed to fetch events");
    } finally {
      setLoading(false);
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

      toast.success("Event Sent to Queue 🚀");
      fetchEvents();
    } catch (error) {
      toast.error("Failed to send event");
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const totalEvents = events.length;
  const clickEvents = events.filter(e => e.type === "click").length;
  const scrollEvents = events.filter(e => e.type === "scroll").length;

  return (
    <>
      {/* Navbar */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow">
        <div className="container">
          <span className="navbar-brand fw-bold">
            🚀 Event Tracker Dashboard
          </span>
        </div>
      </nav>

      {/* Main Section */}
      <div className="container py-5">

        {/* Stats Cards */}
        <div className="row mb-4">
          <div className="col-md-4">
            <div className="card shadow border-0 text-center p-3">
              <h6>Total Events</h6>
              <h3 className="text-primary fw-bold">{totalEvents}</h3>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card shadow border-0 text-center p-3">
              <h6>Click Events</h6>
              <h3 className="text-success fw-bold">{clickEvents}</h3>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card shadow border-0 text-center p-3">
              <h6>Scroll Events</h6>
              <h3 className="text-warning fw-bold">{scrollEvents}</h3>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="d-flex justify-content-center gap-3 mb-4">
          <button
            className="btn btn-success px-4 shadow"
            onClick={sendEvent}
          >
            Send Test Event
          </button>

          <button
            className="btn btn-outline-primary px-4 shadow"
            onClick={fetchEvents}
          >
            Refresh Data
          </button>
        </div>

        {/* Table Card */}
        <div className="card shadow-lg border-0">
          <div className="card-body">

            <h5 className="mb-3 fw-bold">Event Logs</h5>

            {loading ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary"></div>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-dark">
                    <tr>
                      <th>Type</th>
                      <th>Metadata</th>
                      <th>Created At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="text-center">
                          No Events Found
                        </td>
                      </tr>
                    ) : (
                      events.map((event) => (
                        <tr key={event._id}>
                          <td>
                            <span
                              className={`badge ${
                                event.type === "click"
                                  ? "bg-success"
                                  : "bg-warning text-dark"
                              }`}
                            >
                              {event.type}
                            </span>
                          </td>
                          <td>
                            <div><strong>Button:</strong> {event.metadata.button || "-"}</div>
                            <div><strong>Page:</strong> {event.metadata.page}</div>
                          </td>
                          <td>
                            {new Date(event.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

          </div>
        </div>

      </div>

      {/* Footer */}
      <footer className="bg-dark text-white text-center py-3 mt-4">
        Built with React + Node + MongoDB + Redis Queue ⚡
      </footer>

      <ToastContainer position="top-right" autoClose={2000} />
    </>
  );
}

export default App;
