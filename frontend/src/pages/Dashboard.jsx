import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../services/api";
import { getCurrentUser, logout } from "../utils/auth";
import "./Dashboard.css";

/** "ROAD_DAMAGE" -> "Road damage" */
function humanize(value, fallback = "Unknown") {
  if (!value) return fallback;
  const text = String(value).replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatDate(date) {
  if (!date) return "Unknown time";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCoordinate(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(5) : "—";
}

function Dashboard() {
  const user = getCurrentUser();

  const [dashboardData, setDashboardData] = useState({
    reportsToday: 0,
    totalReports: 0,
    incidents: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("ner_token");

        const response = await fetch(
          `${API_BASE_URL}/api/field-officer/incidents`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.status === 401) {
          setSessionExpired(true);
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "We couldn't load your reports.");
        }

        setDashboardData({
          reportsToday: data.reportsToday || 0,
          totalReports: data.totalReports || 0,
          incidents: Array.isArray(data.incidents) ? data.incidents : [],
        });
      } catch (err) {
        setError(err.message || "We couldn't load your reports.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <section className="field-dashboard">
      <header className="field-dashboard__header">
        <div>
          <h1>{firstName ? `Hello, ${firstName}` : "Dashboard"}</h1>
          <p className="field-dashboard__subtitle">
            {user?.officerId ? `Officer ID ${user.officerId}` : "Field officer"}
          </p>
        </div>

        <Link to="/field-officer/report" className="field-dashboard__primary">
          Report an incident
        </Link>
      </header>

      <dl className="field-dashboard__stats">
        <div className="field-dashboard__stat">
          <dt>Reports today</dt>
          <dd>{loading ? "—" : dashboardData.reportsToday}</dd>
        </div>
        <div className="field-dashboard__stat">
          <dt>All your reports</dt>
          <dd>{loading ? "—" : dashboardData.totalReports}</dd>
        </div>
      </dl>

      {sessionExpired ? (
        <p className="field-dashboard__error" role="alert">
          Your login has expired.{" "}
          <Link
            to="/field-officer/login"
            onClick={logout}
            className="field-dashboard__error-link"
          >
            Log in again
          </Link>{" "}
          to see your reports.
        </p>
      ) : error ? (
        <p className="field-dashboard__error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="field-dashboard__reports" aria-labelledby="reports-title">
        <h2 id="reports-title">Your recent reports</h2>

        {loading ? (
          <p className="field-dashboard__empty">Loading reports…</p>
        ) : error || sessionExpired ? (
          <p className="field-dashboard__empty">Reports can't be shown right now.</p>
        ) : dashboardData.incidents.length === 0 ? (
          <div className="field-dashboard__empty">
            <p>You haven't reported anything yet.</p>
            <p>
              When you see a landslide, flood or damaged road, report it with a
              photo and its location so it shows up for anyone planning a route
              nearby.
            </p>
          </div>
        ) : (
          <ul className="field-dashboard__report-list">
            {dashboardData.incidents.map((incident) => {
              const severity = String(incident.severity || "").toLowerCase();
              const status = String(incident.status || "").toLowerCase();

              return (
                <li
                  className="field-dashboard__report"
                  key={incident._id || incident.incidentId}
                >
                  <div className="field-dashboard__report-main">
                    <div className="field-dashboard__report-title">
                      <h3>{humanize(incident.type, "Incident")}</h3>
                      <span
                        className={`field-dashboard__severity field-dashboard__severity--${severity}`}
                      >
                        {humanize(incident.severity)} severity
                      </span>
                    </div>

                    {incident.description ? (
                      <p className="field-dashboard__report-description">
                        {incident.description}
                      </p>
                    ) : null}

                    <p className="field-dashboard__report-meta-line">
                      {formatCoordinate(incident.latitude)}, {formatCoordinate(incident.longitude)}
                      {incident.incidentId ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          {incident.incidentId}
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="field-dashboard__report-meta">
                    <span
                      className={`field-dashboard__status field-dashboard__status--${status}`}
                    >
                      {humanize(incident.status)}
                    </span>
                    <span className="field-dashboard__report-date">
                      {formatDate(incident.createdAt)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}

export default Dashboard;
