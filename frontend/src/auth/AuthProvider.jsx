import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext";
import { apiRequest, SESSION_EXPIRED } from "../services/api";
import { clearSession, getToken, readStoredUser, saveSession } from "../utils/auth";

// One copy of the login state, so every page updates when it changes.
function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const signIn = useCallback((token, nextUser) => {
    saveSession(token, nextUser);
    setUser(nextUser);
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  useEffect(() => {
    // Keep other open tabs in step.
    const sync = () => setUser(readStoredUser());
    window.addEventListener("storage", sync);
    window.addEventListener(SESSION_EXPIRED, signOut);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(SESSION_EXPIRED, signOut);
    };
  }, [signOut]);

  // A stored login may have expired or been deactivated since the last visit.
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    apiRequest("/api/auth/me")
      .then((data) => {
        if (getToken() === token) signIn(token, data.user);
      })
      .catch(() => {
        // A 401 signs out through SESSION_EXPIRED; other failures keep the session.
      });
  }, [signIn]);

  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
