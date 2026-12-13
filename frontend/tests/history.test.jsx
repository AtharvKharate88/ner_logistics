import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi, open, USERS } from "./helpers.jsx";

const TRIP = {
  origin: "Guwahati",
  destination: "Shillong",
  departureDate: "2025-07-15",
  cargoType: "medicine",
  weight: 500,
  vehicleType: "Truck",
  recommendedRouteId: "route_1",
  createdAt: "2026-01-01T10:00:00Z",
};

describe("route history", () => {
  it("asks a visitor to log in", () => {
    const calls = mockApi();
    open("/route-history");
    expect(screen.getByRole("heading", { name: "Log in to see your history" })).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("lists saved trips with the token attached", async () => {
    const calls = mockApi({ "GET /api/routes/history": { routes: [TRIP] } });
    open("/route-history", USERS.user);
    expect(await screen.findByText("1 trip")).toBeInTheDocument();
    expect(screen.getByText("500 kg")).toBeInTheDocument();
    expect(screen.getByText("Route 1")).toBeInTheDocument();
    expect(calls.find((c) => c.path === "/api/routes/history").headers.Authorization).toBe("Bearer test-token");
  });

  it("shows an empty state", async () => {
    mockApi({ "GET /api/routes/history": { routes: [] } });
    open("/route-history", USERS.user);
    expect(await screen.findByRole("heading", { name: "No trips yet" })).toBeInTheDocument();
  });

  it("recovers from an error", async () => {
    let attempts = 0;
    mockApi({ "GET /api/routes/history": () => (++attempts === 1 ? [{ message: "Database down" }, 503] : [{ routes: [TRIP] }, 200]) });
    const actor = open("/route-history", USERS.user);
    expect(await screen.findByText("Database down")).toBeInTheDocument();
    await actor.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("1 trip")).toBeInTheDocument();
  });
});
