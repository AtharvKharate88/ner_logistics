const TOKEN_KEY = "ner_token";
const USER_KEY = "ner_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function readStoredUser() {
  try {
    const user = localStorage.getItem(USER_KEY);
    return user && getToken() ? JSON.parse(user) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Where each role lands after logging in. */
export function homeFor(role) {
  if (role === "ADMIN") return "/admin";
  if (role === "FIELD_OFFICER") return "/dashboard";
  return "/route-planner";
}
