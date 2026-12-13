import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi, open, USERS } from "./helpers.jsx";

const incident = (extra) => ({
  _id: "i1",
  incidentId: "INC-1",
  type: "ROAD_DAMAGE",
  severity: "HIGH",
  status: "REPORTED",
  description: "Cracked surface",
  latitude: 25.9,
  longitude: 91.8,
  createdAt: "2026-01-01T10:00:00Z",
  reportedBy: { name: "Ravi Officer", officerId: "FO-7" },
  ...extra,
});

describe("field officer", () => {
  it("sees their counts, reports and rejection reasons", async () => {
    mockApi({
      "GET /api/field-officer/incidents": {
        reportsToday: 2,
        totalReports: 7,
        incidents: [incident({ status: "REJECTED", rejectionReason: "Duplicate report" })],
      },
    });
    open("/dashboard", USERS.officer);
    expect(await screen.findByRole("heading", { name: "Road damage" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hello, Ravi");
    expect(screen.getByText("Reports today").parentElement).toHaveTextContent("2");
    expect(screen.getByText("All your reports").parentElement).toHaveTextContent("7");
    expect(screen.getByText("Reason for rejection: Duplicate report")).toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
  });

  it("needs a location, then sends the report as form data", async () => {
    const calls = mockApi({ "POST /api/incidents": { incident: { incidentId: "INC-9" } } });
    const actor = open("/field-officer/report", USERS.officer);

    await actor.type(screen.getByLabelText("Latitude"), "25.5");
    await actor.type(screen.getByLabelText("Longitude"), "91.5");
    await actor.selectOptions(screen.getByLabelText("Type"), "FLOOD");
    await actor.selectOptions(screen.getByLabelText("Severity"), "HIGH");
    await actor.type(screen.getByLabelText("Details (optional)"), "Water on road");
    await actor.click(screen.getByRole("button", { name: "Send report" }));

    expect(await screen.findByRole("heading", { name: "Report sent" })).toBeInTheDocument();
    expect(screen.getByText("INC-9")).toBeInTheDocument();
    expect(calls.find((c) => c.path === "/api/incidents").body).toEqual({
      latitude: "25.5",
      longitude: "91.5",
      type: "FLOOD",
      severity: "HIGH",
      description: "Water on road",
    });
  });
});

describe("admin", () => {
  const pending = { "GET /api/admin/incidents?status=REPORTED": { pendingCount: 1, incidents: [incident()] } };

  it("approves a report", async () => {
    const calls = mockApi({ ...pending, "PATCH /api/admin/incidents/i1/approve": { success: true } });
    const actor = open("/admin", USERS.admin);
    await actor.click(await screen.findByRole("button", { name: "Approve" }));
    await waitFor(() => expect(calls.some((c) => c.method === "PATCH")).toBe(true));
    expect(screen.getByText("1 report awaiting review")).toBeInTheDocument();
  });

  it("requires a reason to reject", async () => {
    const calls = mockApi({ ...pending, "PATCH /api/admin/incidents/i1/reject": { success: true } });
    const actor = open("/admin", USERS.admin);
    await actor.click(await screen.findByRole("button", { name: "Reject" }));
    expect(screen.getByRole("button", { name: "Confirm rejection" })).toBeDisabled();
    await actor.type(screen.getByRole("textbox"), "Not on a road");
    await actor.click(screen.getByRole("button", { name: "Confirm rejection" }));
    await waitFor(() => expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({ reason: "Not on a road" }));
  });

  it("filters all incidents and resolves one", async () => {
    const list = { pendingCount: 0, incidents: [incident({ status: "CONFIRMED" })] };
    const calls = mockApi({ ...pending, "GET /api/admin/incidents": list, "GET /api/admin/incidents?status=CONFIRMED": list, "PATCH /api/admin/incidents/i1/resolve": {} });
    const actor = open("/admin", USERS.admin);
    await actor.click(screen.getByRole("button", { name: "All incidents" }));
    await actor.selectOptions(screen.getByLabelText("Show"), "CONFIRMED");
    await actor.click(await screen.findByRole("button", { name: "Mark resolved" }));
    await waitFor(() => expect(calls.some((c) => c.path.endsWith("/i1/resolve"))).toBe(true));
  });

  it("creates and deactivates accounts", async () => {
    const calls = mockApi({
      ...pending,
      "GET /api/admin/users": { users: [USERS.admin, USERS.officer] },
      "POST /api/admin/users": { success: true },
      "PATCH /api/admin/users/u2": { success: true },
    });
    const actor = open("/admin", USERS.admin);
    await actor.click(screen.getByRole("button", { name: "Users" }));
    await actor.click(await screen.findByRole("button", { name: "Deactivate" }));
    await waitFor(() => expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({ active: false }));

    const form = within(screen.getByRole("button", { name: "Create account" }).closest("form"));
    await actor.type(form.getByLabelText("Name"), "New Person");
    await actor.type(form.getByLabelText("Username"), "newp");
    await actor.type(form.getByLabelText("Password (8+ characters)"), "secret123");
    await actor.click(form.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText('Account "newp" created.')).toBeInTheDocument();
    expect(calls.find((c) => c.method === "POST").body).toEqual({
      name: "New Person",
      username: "newp",
      password: "secret123",
      role: "FIELD_OFFICER",
      officerId: "",
    });
  });
});
