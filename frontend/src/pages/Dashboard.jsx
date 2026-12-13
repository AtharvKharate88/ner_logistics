import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { apiRequest } from "../services/api";
import {
  formatCoordinate,
  formatDateTime,
  humanize,
  statusLabel,
} from "../utils/incidentFormat";
import "./Dashboard.css";

function Dashboard() {
  const { user } = useAuth();

  const [dashboardData, setDashboardData] = useState({
    reportsToday: 0,
    totalReports: 0,
    incidents: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    apiRequest("/api/field-officer/incidents")
      .then((data) => {
        if (!active) return;
        setDashboardData({
          reportsToday: data.reportsToday || 0,
          totalReports: data.totalReports || 0,
          incidents: Array.isArray(data.incidents) ? data.incidents : [],
        });
      })
      .catch((err) => {
        if (active) setError(err.message || "We couldn't load your reports.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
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

      {error ? (
        <p className="field-dashboard__error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="field-dashboard__reports" aria-labelledby="reports-title">
        <h2 id="reports-title">Your recent reports</h2>

        {loading ? (
          <p className="field-dashboard__empty">Loading reports…</p>
        ) : error ? (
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

                    {incident.status === "REJECTED" && incident.rejectionReason ? (
                      <p className="field-dashboard__reason">
                        Reason for rejection: {incident.rejectionReason}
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
                      {statusLabel(incident.status)}
                    </span>
                    <span className="field-dashboard__report-date">
                      {formatDateTime(incident.createdAt)}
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
