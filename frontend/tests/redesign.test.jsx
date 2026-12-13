import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi, open, PLAN } from "./helpers.jsx";

describe("redesigned pieces", () => {
  it("lets the planner highlight another route on the map", async () => {
    mockApi({ "POST /api/routes/plan": PLAN });
    const actor = open("/route-planner");
    await actor.selectOptions(screen.getByLabelText("From"), "Guwahati");
    await actor.selectOptions(screen.getByLabelText("To"), "Shillong");
    await actor.click(screen.getByRole("button", { name: "Find routes" }));

    const results = within(screen.getByRole("complementary", { name: "Results" }));
    const second = await results.findByRole("button", { name: /Route 2/ });
    const widths = () => screen.getAllByTestId("map-line").map((line) => line.dataset.weight);
    expect(widths()).toEqual(["6", "2.5", "2.5"]);

    await actor.click(second);
    expect(second).toHaveAttribute("aria-pressed", "true");
    expect(widths()).toEqual(["3.5", "6", "2.5"]);
    // The newly selected line must explicitly clear its dashes.
    expect(screen.getAllByTestId("map-line")[1]).toHaveAttribute("data-dash", "null");
    expect(results.getByRole("heading", { name: "Risk on Route 2" })).toBeInTheDocument();
    expect(results.getByRole("img", { name: /average 57 and riskiest stretch 92/ })).toBeInTheDocument();
  });

  it("shows the example figures on the home page without animation", () => {
    mockApi();
    open("/");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("North-East India");
    expect(screen.getByText("22,600")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Report an incident" })).toHaveAttribute("href", "/field-officer/report");
  });
});
