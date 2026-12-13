import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { apiRequest } from "../services/api";
import {
  formatCoordinate,
  formatDateTime,
  humanize,
  statusLabel,
} from "../utils/incidentFormat";
import "./Dashboard.css";
import "./AdminPanel.css";

const TABS = [
  { id: "pending", label: "Pending review" },
  { id: "all", label: "All incidents" },
  { id: "users", label: "Users" },
];

const STATUS_FILTERS = ["", "REPORTED", "CONFIRMED", "REJECTED", "RESOLVED"];

/** Loads a GET endpoint; reload() fetches it again. */
function useApi(path) {
  const [state, setState] = useState({ data: null, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;

    apiRequest(path)
      .then((data) => active && setState({ data, error: "" }))
      .catch((error) => active && setState((old) => ({ ...old, error: error.message })));

    return () => {
      active = false;
    };
  }, [path, version]);

  return { ...state, reload: () => setVersion((current) => current + 1) };
}

function IncidentCard({ incident, onChanged }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const act = async (action, body) => {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/api/admin/incidents/${incident._id}/${action}`, {
        method: "PATCH",
        body,
      });
      onChanged();
    } catch (requestError) {
      setError(requestError.message);
      // Someone else may have reviewed it first, so show the current state.
      if (requestError.status === 409) onChanged();
    } finally {
      setBusy(false);
    }
  };

  const { latitude, longitude, reportedBy } = incident;
  const status = String(incident.status || "").toLowerCase();
  const severity = String(incident.severity || "").toLowerCase();

  return (
    <li className="admin__card">
      {incident.photoUrl ? (
        <a href={incident.photoUrl} target="_blank" rel="noreferrer" className="admin__photo">
          <img src={incident.photoUrl} alt={`Photo of the reported ${humanize(incident.type)}`} />
        </a>
      ) : (
        <div className="admin__photo admin__photo--empty">No photo</div>
      )}

      <div className="admin__body">
        <div className="field-dashboard__report-title">
          <h3>{humanize(incident.type, "Incident")}</h3>
          <span className={`field-dashboard__severity field-dashboard__severity--${severity}`}>
            {humanize(incident.severity)} severity
          </span>
          <span className={`field-dashboard__status field-dashboard__status--${status}`}>
            {statusLabel(incident.status)}
          </span>
        </div>

        {incident.description ? (
          <p className="field-dashboard__report-description">{incident.description}</p>
        ) : null}

        {incident.rejectionReason ? (
          <p className="field-dashboard__reason">
            Reason for rejection: {incident.rejectionReason}
          </p>
        ) : null}

        <p className="field-dashboard__report-meta-line">
          {reportedBy?.name || "Unknown officer"}
          {reportedBy?.officerId ? ` (${reportedBy.officerId})` : ""}
          {" · "}
          {formatDateTime(incident.createdAt)}
          {" · "}
          <a
            className="admin__map-link"
            href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=14/${latitude}/${longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            {formatCoordinate(latitude)}, {formatCoordinate(longitude)} (view on map)
          </a>
        </p>

        {error ? (
          <p className="field-dashboard__error" role="alert">
            {error}
          </p>
        ) : null}

        {incident.status === "REPORTED" && !rejecting ? (
          <div className="admin__actions">
            <button type="button" className="admin__button" disabled={busy} onClick={() => act("approve")}>
              Approve
            </button>
            <button type="button" className="admin__button admin__button--quiet" disabled={busy} onClick={() => setRejecting(true)}>
              Reject
            </button>
          </div>
        ) : null}

        {incident.status === "REPORTED" && rejecting ? (
          <form
            className="admin__reject"
            onSubmit={(event) => {
              event.preventDefault();
              act("reject", { reason });
            }}
          >
            <label>
              <span>Why is it being rejected? The officer will see this.</span>
              <textarea
                rows="2"
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <div className="admin__actions">
              <button type="submit" className="admin__button" disabled={busy || !reason.trim()}>
                Confirm rejection
              </button>
              <button type="button" className="admin__button admin__button--quiet" onClick={() => setRejecting(false)}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {incident.status === "CONFIRMED" ? (
          <div className="admin__actions">
            <button type="button" className="admin__button admin__button--quiet" disabled={busy} onClick={() => act("resolve")}>
              Mark resolved
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}

function IncidentList({ status, emptyText }) {
  const { data, error, reload } = useApi(
    `/api/admin/incidents${status ? `?status=${status}` : ""}`
  );

  if (error) {
    return (
      <p className="field-dashboard__error" role="alert">
        {error}
      </p>
    );
  }
  if (!data) return <p className="field-dashboard__empty">Loading incidents…</p>;

  return (
    <>
      <p className="admin__count">
        {data.pendingCount} {data.pendingCount === 1 ? "report" : "reports"} awaiting review
      </p>
      {data.incidents.length === 0 ? (
        <p className="field-dashboard__empty">{emptyText}</p>
      ) : (
        <ul className="admin__list">
          {data.incidents.map((incident) => (
            <IncidentCard key={incident._id} incident={incident} onChanged={reload} />
          ))}
        </ul>
      )}
    </>
  );
}

function AllIncidents() {
  const [status, setStatus] = useState("");

  return (
    <>
      <label className="admin__filter">
        <span>Show</span>
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          {STATUS_FILTERS.map((value) => (
            <option key={value} value={value}>
              {value ? statusLabel(value) : "All statuses"}
            </option>
          ))}
        </select>
      </label>
      <IncidentList key={status} status={status} emptyText="No incidents to show." />
    </>
  );
}

const EMPTY_USER = { name: "", username: "", password: "", role: "FIELD_OFFICER", officerId: "" };

function Users() {
  const { user: me } = useAuth();
  const { data, error, reload } = useApi("/api/admin/users");
  const [form, setForm] = useState(EMPTY_USER);
  const [message, setMessage] = useState({ text: "", isError: false });
  const [busy, setBusy] = useState(false);

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const run = async (request, successText) => {
    setBusy(true);
    setMessage({ text: "", isError: false });
    try {
      await request();
      setMessage({ text: successText, isError: false });
      reload();
      return true;
    } catch (requestError) {
      setMessage({ text: requestError.message, isError: true });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const createUser = async (event) => {
    event.preventDefault();
    const created = await run(
      () => apiRequest("/api/admin/users", { method: "POST", body: form }),
      `Account "${form.username}" created.`
    );
    if (created) setForm(EMPTY_USER);
  };

  const setActive = (account, active) =>
    run(
      () => apiRequest(`/api/admin/users/${account.id}`, { method: "PATCH", body: { active } }),
      `${account.username} ${active ? "reactivated" : "deactivated"}.`
    );

  return (
    <>
      <form className="admin__form" onSubmit={createUser}>
        <h2>Add a field officer or admin</h2>
        <div className="admin__fields">
          <label>
            <span>Name</span>
            <input name="name" value={form.name} onChange={update} required />
          </label>
          <label>
            <span>Username</span>
            <input name="username" value={form.username} onChange={update} required autoComplete="off" />
          </label>
          <label>
            <span>Password (8+ characters)</span>
            <input name="password" type="password" value={form.password} onChange={update} required autoComplete="new-password" />
          </label>
          <label>
            <span>Role</span>
            <select name="role" value={form.role} onChange={update}>
              <option value="FIELD_OFFICER">Field officer</option>
              <option value="ADMIN">Administrator</option>
            </select>
          </label>
          <label>
            <span>Officer ID (optional)</span>
            <input name="officerId" value={form.officerId} onChange={update} />
          </label>
        </div>
        <button type="submit" className="admin__button" disabled={busy}>
          Create account
        </button>
      </form>

      {message.text ? (
        <p className={message.isError ? "field-dashboard__error" : "admin__success"} role="status">
          {message.text}
        </p>
      ) : null}

      {error ? (
        <p className="field-dashboard__error" role="alert">
          {error}
        </p>
      ) : null}

      {!data && !error ? <p className="field-dashboard__empty">Loading accounts…</p> : null}

      <ul className="admin__list">
        {data?.users.map((account) => (
          <li key={account.id} className="admin__user">
            <div>
              <strong>{account.name}</strong>
              <p className="field-dashboard__report-meta-line">
                {account.username} · {humanize(account.role)}
                {account.officerId ? ` · ${account.officerId}` : ""}
                {account.active ? "" : " · Deactivated"}
              </p>
            </div>
            {account.id !== me.id ? (
              <button
                type="button"
                className="admin__button admin__button--quiet"
                disabled={busy}
                onClick={() => setActive(account, !account.active)}
              >
                {account.active ? "Deactivate" : "Reactivate"}
              </button>
            ) : (
              <span className="admin__you">You</span>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function AdminPanel() {
  const [tab, setTab] = useState("pending");

  return (
    <section className="field-dashboard">
      <header>
        <h1>Admin panel</h1>
        <p className="field-dashboard__subtitle">
          Review officer reports and manage accounts.
        </p>
      </header>

      <nav className="admin__tabs" aria-label="Admin sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {tab === "pending" ? (
        <IncidentList status="REPORTED" emptyText="Nothing is waiting for review." />
      ) : null}
      {tab === "all" ? <AllIncidents /> : null}
      {tab === "users" ? <Users /> : null}
    </section>
  );
}

export default AdminPanel;
