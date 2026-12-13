const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(
  /\/$/,
  ""
);

import { getToken } from "../utils/auth";

export const SESSION_EXPIRED = "ner:session-expired";

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      (payload && typeof payload === "object" && payload.message) ||
      (typeof payload === "string" && payload.trim()) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

/** Call the Express API, sending the login token when there is one. */
export async function apiRequest(path, { method = "GET", body } = {}) {
  const token = getToken();
  const isForm = body instanceof FormData;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }

  // A 401 for a request that carried a token means that login is no longer valid.
  if (response.status === 401 && token) {
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }

  return parseResponse(response);
}

/**
 * Plan routes via the Express API (which proxies to the Python route engine).
 * @param {{
 *   origin: string,
 *   destination: string,
 *   departureDate: string,
 *   cargoType: string,
 *   weight: number,
 *   vehicleType: string
 * }} data
 */
export async function planRoute(data) {
  const payload = await apiRequest("/api/routes/plan", { method: "POST", body: data });

  if (!payload || typeof payload !== "object" || !Array.isArray(payload.routes)) {
    throw new Error("The route service returned an unexpected response.");
  }

  return payload;
}

export { API_BASE_URL };
export default API_BASE_URL;
