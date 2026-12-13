import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi, open, PLAN } from "./helpers.jsx";

async function search(actor) {
  await actor.selectOptions(screen.getByLabelText("From"), "Guwahati");
  await actor.selectOptions(screen.getByLabelText("To"), "Shillong");
  const date = screen.getByLabelText("Departure date");
  await actor.clear(date);
  await actor.type(date, "2025-07-15");
  await actor.click(screen.getByRole("button", { name: "Find routes" }));
}

describe("route planner", () => {
  it("validates before calling the server", async () => {
    const calls = mockApi();
    const actor = open("/route-planner");
    await actor.click(screen.getByRole("button", { name: "Find routes" }));
    expect(screen.getByText("Origin is required.")).toBeInTheDocument();
    expect(screen.getByText("Destination is required.")).toBeInTheDocument();
    expect(calls.filter((c) => c.path === "/api/routes/plan")).toHaveLength(0);
  });

  it("rejects the same town twice", async () => {
    mockApi();
    const actor = open("/route-planner");
    await actor.selectOptions(screen.getByLabelText("From"), "Imphal");
    await actor.selectOptions(screen.getByLabelText("To"), "Imphal");
    await actor.click(screen.getByRole("button", { name: "Find routes" }));
    expect(screen.getByText("Origin and destination must be different.")).toBeInTheDocument();
  });

  it("sends the trip, draws every route and opens the comparison", async () => {
    const calls = mockApi({ "POST /api/routes/plan": PLAN });
    const actor = open("/route-planner");
    await search(actor);

    expect(await screen.findByRole("heading", { name: "3 routes found" })).toBeInTheDocument();
    expect(calls.find((c) => c.path === "/api/routes/plan").body).toEqual({
      origin: "Guwahati",
      destination: "Shillong",
      departureDate: "2025-07-15",
      cargoType: "medicine",
      weight: 500,
      vehicleType: "Truck",
    });
    expect(screen.getAllByTestId("map-line")).toHaveLength(3);
    expect(screen.getAllByTestId("map-marker")).toHaveLength(2);

    await actor.click(screen.getByRole("button", { name: "Compare route risk" }));
    await waitFor(() => expect(window.location.pathname).toBe("/risk-prediction"));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Guwahati.*Shillong/);
    expect(screen.getByRole("heading", { name: "Why Route 1 is recommended" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Incidents near Route 1" })).toBeInTheDocument();
    expect(screen.getByText("Debris near bridge")).toBeInTheDocument();

    const second = screen.getByRole("button", { name: /Route 2/ });
    await actor.click(second);
    expect(second).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("heading", { name: /Incidents near/ })).not.toBeInTheDocument();
    expect(within(second).getByText("170 km")).toBeInTheDocument();
  });

  it("warns when the routes are samples", async () => {
    mockApi({ "POST /api/routes/plan": { ...PLAN, demoFallback: true } });
    const actor = open("/route-planner");
    await search(actor);
    expect(await screen.findByText("Showing sample routes")).toBeInTheDocument();
  });

  it("explains a failure and can retry", async () => {
    let attempts = 0;
    mockApi({ "POST /api/routes/plan": () => (++attempts === 1 ? [{ message: "down" }, 503] : [PLAN, 200]) });
    const actor = open("/route-planner");
    await search(actor);
    expect(await screen.findByRole("alert")).toHaveTextContent("The route service is currently unavailable");
    await actor.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "3 routes found" })).toBeInTheDocument();
  });
});
