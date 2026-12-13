import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi, open, USERS } from "./helpers.jsx";

const path = () => window.location.pathname;
const primaryNav = () => screen.getByRole("navigation", { name: "Primary" });
const heading = (name) => screen.findByRole("heading", { level: 1, name });

describe("pages and guards", () => {
  it("shows the home page with a way into the planner", async () => {
    mockApi();
    open("/");
    expect(screen.getAllByRole("link", { name: /plan a route/i })[0]).toHaveAttribute("href", "/route-planner");
  });

  it.each([
    ["/login", "Log in"],
    ["/signup", "Create an account"],
    ["/route-planner", "Route planner"],
    ["/risk-prediction", "No routes to compare yet"],
    ["/nowhere", "This page doesn't exist"],
  ])("%s renders its page", async (url, title) => {
    mockApi();
    open(url);
    expect(await heading(title)).toBeInTheDocument();
  });

  it.each(["/dashboard", "/admin", "/field-officer/report", "/field-officer/login"])(
    "%s sends a visitor to the login page",
    async (url) => {
      mockApi();
      open(url);
      await waitFor(() => expect(path()).toBe("/login"));
    }
  );

  it.each([
    ["/admin", "user", "/route-planner"],
    ["/dashboard", "user", "/route-planner"],
    ["/admin", "officer", "/dashboard"],
    ["/dashboard", "admin", "/admin"],
  ])("%s redirects a %s to %s", async (url, who, target) => {
    mockApi({ "GET /api/field-officer/incidents": { incidents: [] }, "GET /api/admin/incidents": { incidents: [], pendingCount: 0 } });
    open(url, USERS[who]);
    await waitFor(() => expect(path()).toBe(target));
  });

  it("offers the main links plus the right account links per role", async () => {
    mockApi();
    open("/nowhere");
    const nav = within(primaryNav());
    for (const [name, href] of [
      ["Home", "/"],
      ["Route planner", "/route-planner"],
      ["Risk prediction", "/risk-prediction"],
      ["History", "/route-history"],
      ["Sign up", "/signup"],
      ["Log in", "/login"],
    ]) {
      expect(nav.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });

  it.each([
    ["admin", "Admin", "/admin"],
    ["officer", "Dashboard", "/dashboard"],
  ])("shows the %s their own area and logs them out to home", async (who, label, href) => {
    mockApi();
    const actor = open("/nowhere", USERS[who]);
    const nav = within(primaryNav());
    expect(nav.getByRole("link", { name: label })).toHaveAttribute("href", href);

    await actor.click(nav.getByRole("button", { name: "Log out" }));
    await waitFor(() => expect(path()).toBe("/"));
    expect(localStorage.getItem("ner_token")).toBeNull();
  });

  it("lists sidebar links by role", () => {
    mockApi();
    open("/nowhere", USERS.officer);
    const side = within(screen.getByRole("navigation", { name: "Application pages" }));
    expect(side.getByRole("link", { name: "Report Incident" })).toBeInTheDocument();
    expect(side.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(side.queryByRole("link", { name: "Admin Panel" })).not.toBeInTheDocument();
  });

  it("signs out when the server rejects the token", async () => {
    mockApi({ "GET /api/auth/me": () => [{ message: "expired" }, 401] });
    open("/nowhere", USERS.user);
    await waitFor(() => expect(localStorage.getItem("ner_token")).toBeNull());
    expect(within(primaryNav()).getByRole("link", { name: "Log in" })).toBeInTheDocument();
  });
});
