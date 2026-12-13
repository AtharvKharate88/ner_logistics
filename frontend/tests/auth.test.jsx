import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockApi, open, USERS } from "./helpers.jsx";

const form = () => within(screen.getByRole("textbox", { name: "Username" }).closest("form"));

describe("log in and sign up", () => {
  it.each([
    ["user", "/route-planner"],
    ["officer", "/dashboard"],
    ["admin", "/admin"],
  ])("logs a %s in and lands on %s", async (who, target) => {
    const calls = mockApi({
      "POST /api/auth/login": { token: "t", user: USERS[who] },
      "GET /api/field-officer/incidents": { incidents: [] },
      "GET /api/admin/incidents": { incidents: [], pendingCount: 0 },
    });
    const actor = open("/login");
    expect(form().getByRole("button", { name: "Log in" })).toBeDisabled();

    await actor.type(screen.getByLabelText("Username"), "asha");
    await actor.type(screen.getByLabelText("Password"), "secret123");
    await actor.click(form().getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(window.location.pathname).toBe(target));
    expect(calls.find((c) => c.path === "/api/auth/login").body).toEqual({ username: "asha", password: "secret123" });
    expect(localStorage.getItem("ner_token")).toBe("t");
  });

  it("shows the server's message when login fails", async () => {
    mockApi({ "POST /api/auth/login": () => [{ message: "Wrong username or password" }, 401] });
    const actor = open("/login");
    await actor.type(screen.getByLabelText("Username"), "asha");
    await actor.type(screen.getByLabelText("Password"), "nope");
    await actor.click(form().getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong username or password");
  });

  it("can reveal the password", async () => {
    mockApi();
    const actor = open("/login");
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    await actor.click(screen.getByRole("button", { name: "Show" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
  });

  it("registers a new account", async () => {
    const calls = mockApi({ "POST /api/auth/register": { token: "t", user: USERS.user } });
    const actor = open("/signup");
    await actor.type(screen.getByLabelText("Your name"), "Asha");
    await actor.type(screen.getByLabelText("Username"), "asha");
    await actor.type(screen.getByLabelText("Password"), "secret123");
    await actor.click(screen.getByRole("button", { name: "Sign up" }));

    await waitFor(() => expect(window.location.pathname).toBe("/route-planner"));
    expect(calls.find((c) => c.path === "/api/auth/register").body).toEqual({ name: "Asha", username: "asha", password: "secret123" });
  });
});
