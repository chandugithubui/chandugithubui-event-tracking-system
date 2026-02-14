import { useEffect, useState } from "react";

function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    const response = await fetch("http://localhost:5000/api/events");
    const data = await response.json();
    setEvents(data);
    setLoading(false);
  };

  const sendEvent = async () => {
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

    fetchEvents(); // auto refresh after event
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-10">

          <div className="card shadow-lg border-0">
            <div className="card-body">

              <h2 className="text-center mb-4 fw-bold text-primary">
                🚀 Event Tracking System
              </h2>

              <div className="d-flex justify-content-center gap-3 mb-4">
                <button
                  className="btn btn-success px-4"
                  onClick={sendEvent}
                >
                  Send Test Event
                </button>

                <button
                  className="btn btn-outline-primary px-4"
                  onClick={fetchEvents}
                >
                  Refresh Table
                </button>
              </div>

              {loading ? (
                <div className="text-center">
                  <div className="spinner-border text-primary"></div>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-bordered table-hover align-middle">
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
                              <span className="badge bg-success">
                                {event.type}
                              </span>
                            </td>
                            <td>
                              <div>
                                <strong>Button:</strong> {event.metadata.button}
                              </div>
                              <div>
                                <strong>Page:</strong> {event.metadata.page}
                              </div>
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
      </div>
    </div>
  );
}

export default App;
