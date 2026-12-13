const STATUS_LABELS = {
  REPORTED: "Awaiting review",
  CONFIRMED: "Approved",
  REJECTED: "Rejected",
  RESOLVED: "Resolved",
};

export function statusLabel(status) {
  return STATUS_LABELS[status] || "Unknown";
}

/** "ROAD_DAMAGE" -> "Road damage" */
export function humanize(value, fallback = "Unknown") {
  if (!value) return fallback;
  const text = String(value).replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatDateTime(date) {
  if (!date) return "Unknown time";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCoordinate(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(5) : "—";
}
