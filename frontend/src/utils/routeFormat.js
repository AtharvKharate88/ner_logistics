/** City list aligned with backend/src/config/cities.js */
export const SUPPORTED_CITIES = [
  "Guwahati",
  "Shillong",
  "Imphal",
  "Kohima",
  "Itanagar",
  "Aizawl",
];

export const CARGO_OPTIONS = [
  { value: "medicine", label: "Medicine" },
  { value: "food", label: "Food" },
  { value: "general", label: "General Cargo" },
  { value: "fuel", label: "Fuel" },
  { value: "perishable", label: "Perishable" },
];

export const VEHICLE_OPTIONS = [
  { value: "Truck", label: "Truck" },
  { value: "MiniTruck", label: "Mini Truck" },
  { value: "Van", label: "Van" },
  { value: "Tempo", label: "Tempo" },
];

/** "route_1" -> "Route 1". */
export function formatRouteName(routeId) {
  const match = /^route_(\d+)$/i.exec(String(routeId || ""));
  if (match) return `Route ${match[1]}`;
  return routeId ? String(routeId) : "Route";
}

function labelFrom(options, value) {
  if (!value) return "—";
  const found = options.find(
    (option) => option.value.toLowerCase() === String(value).toLowerCase()
  );
  if (found) return found.label;
  const text = String(value);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatCargo(value) {
  return labelFrom(CARGO_OPTIONS, value);
}

export function formatVehicle(value) {
  return labelFrom(VEHICLE_OPTIONS, value);
}

/** "2025-07-15" -> "15 Jul 2025". */
export function formatTripDate(value) {
  if (!value) return "—";
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** A place name, or "26.1445,91.7362" -> "26.14°N, 91.74°E". */
export function formatPlace(value) {
  const text = String(value || "").trim();
  const match = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/.exec(text);
  if (!match) return text || "—";
  const lat = Number(match[1]);
  const lon = Number(match[2]);
  return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? "E" : "W"}`;
}

export function formatDistance(km) {
  if (!Number.isFinite(km)) return "—";
  return `${Math.round(km).toLocaleString()} km`;
}

export function formatDuration(hours) {
  if (!Number.isFinite(hours) || hours < 0) return "—";
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export function formatRiskScore(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return "N/A";
  }
  return String(Math.round(Number(score)));
}

// Scores are percentiles below 100; don't round 99.6 up to a perfect 100.
export function formatScore(value) {
  const number = Number(value);
  if (value === null || value === undefined || !Number.isFinite(number)) return "—";
  if (number >= 99.5 && number < 100) return number.toFixed(1);
  return String(Math.round(number));
}

export function normalizeRiskLevel(level) {
  const value = String(level || "UNKNOWN").toUpperCase();
  if (value === "LOW" || value === "MEDIUM" || value === "HIGH") return value;
  if (value === "UNAVAILABLE" || value === "UNKNOWN") return "UNKNOWN";
  return value;
}

export function riskClass(level) {
  const normalized = normalizeRiskLevel(level);
  if (normalized === "LOW") return "risk--low";
  if (normalized === "MEDIUM") return "risk--medium";
  if (normalized === "HIGH") return "risk--high";
  return "risk--unknown";
}

/** Convert GeoJSON [lon, lat] pairs to Leaflet [lat, lon]. */
export function geometryToLatLngs(geometry) {
  if (!geometry || !geometry.coordinates) return [];

  if (geometry.type === "Point") {
    const [lon, lat] = geometry.coordinates;
    if (Number.isFinite(lat) && Number.isFinite(lon)) return [[lat, lon]];
    return [];
  }

  if (geometry.type === "LineString" && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates
      .filter((pair) => Array.isArray(pair) && pair.length >= 2)
      .map(([lon, lat]) => [lat, lon])
      .filter(([lat, lon]) => Number.isFinite(lat) && Number.isFinite(lon));
  }

  return [];
}

export function friendlyApiError(error) {
  if (!error) {
    return "Unable to plan your route. Please try again.";
  }

  const status = error.status;
  const message = String(error.message || "");

  if (status === 400) {
    return message || "Please check the form details and try again.";
  }
  if (status === 404) {
    return "No feasible route was found between the selected locations.";
  }
  if (status === 503) {
    return "The route service is currently unavailable. Please try again shortly.";
  }
  if (message.toLowerCase().includes("failed to fetch") || message.toLowerCase().includes("network")) {
    return "Unable to reach the route service. Confirm the backend is running and try again.";
  }

  return "Unable to plan your route. Please check the locations and try again.";
}
