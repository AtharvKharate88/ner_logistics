import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import App from "../src/App.jsx";
import AuthProvider from "../src/auth/AuthProvider.jsx";

export const USERS = {
  user: { id: "u1", name: "Asha Traveller", username: "asha", role: "USER", active: true },
  officer: { id: "u2", name: "Ravi Officer", username: "ravi", role: "FIELD_OFFICER", officerId: "FO-7", active: true },
  admin: { id: "u3", name: "Mina Admin", username: "mina", role: "ADMIN", active: true },
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/**
 * Fake Express API. `handlers` maps "METHOD /path" to a body, or a function
 * returning [body, status]. Every request is recorded in `calls`.
 */
export function mockApi(handlers = {}) {
  const calls = [];
  vi.stubGlobal("fetch", async (url, options = {}) => {
    const { pathname, search } = new URL(url);
    const method = options.method || "GET";
    const isForm = options.body instanceof FormData;
    const call = {
      method,
      path: pathname + search,
      headers: options.headers || {},
      body: isForm ? Object.fromEntries(options.body) : options.body && JSON.parse(options.body),
    };
    calls.push(call);

    let handler = handlers[`${method} ${pathname}${search}`] ?? handlers[`${method} ${pathname}`];
    if (handler === undefined && pathname === "/api/auth/me") handler = () => [{ message: "offline" }, 503];
    if (handler === undefined) return json({ message: `No mock for ${method} ${pathname}` }, 500);
    if (typeof handler !== "function") return json(handler);
    const [body, status] = await handler(call);
    return json(body, status);
  });
  return calls;
}

export function open(path, user) {
  if (user) {
    localStorage.setItem("ner_token", "test-token");
    localStorage.setItem("ner_user", JSON.stringify(user));
  }
  window.history.pushState({}, "", path);
  const actor = userEvent.setup();
  render(
    <AuthProvider>
      <App />
    </AuthProvider>
  );
  return actor;
}

const route = (n, extra) => ({
  routeId: `route_${n}`,
  distanceKm: 90 + n * 40,
  estimatedTimeHours: n + 0.5,
  risk: {
    available: true,
    score: 55 + n,
    maxScore: 90 + n,
    level: "HIGH",
    coveragePercent: 95,
    coverageStatus: "sufficient",
    highRiskSegmentCount: 10 * n,
  },
  geometry: { type: "LineString", coordinates: [[91.73, 26.14], [91.8, 25.9], [91.88, 25.57]] },
  currentIncidents: [],
  ...extra,
});

export const PLAN = {
  origin: "Guwahati",
  destination: "Shillong",
  departureDate: "2025-07-15",
  cargoType: "medicine",
  vehicleType: "Truck",
  weight: 500,
  originCoordinates: { lat: 26.14, lon: 91.73 },
  destinationCoordinates: { lat: 25.57, lon: 91.88 },
  recommendedRouteId: "route_1",
  routes: [
    route(1, {
      currentIncidents: [
        { incidentId: "INC-1", type: "LANDSLIDE", severity: "MEDIUM", description: "Debris near bridge", distanceFromRouteKm: 0.8 },
      ],
    }),
    route(2),
    route(3),
  ],
};
