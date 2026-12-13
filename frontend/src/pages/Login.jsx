import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { apiRequest } from "../services/api";
import { homeFor } from "../utils/auth";
import PasswordField from "../components/PasswordField";
import Backdrop from "../components/Backdrop";
import "./Auth.css";

function Login() {
  const location = useLocation();
  const { user, signIn } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to={location.state?.from || homeFor(user.role)} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: { username, password },
      });
      signIn(data.token, data.user);
    } catch (requestError) {
      setError(requestError.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <Backdrop />
      <div className="auth__container">
        <section className="auth__info">
          <h1>Log in</h1>

          <p className="auth__description">
            One login for travellers, field officers and administrators.
          </p>

          <p className="auth__list-title">What your account lets you do</p>
          <ul className="auth__list">
            <li>Everyone: keep a history of the routes you plan.</li>
            <li>Field officers: report road problems and follow their review.</li>
            <li>Administrators: approve reports and manage accounts.</li>
          </ul>
        </section>

        <section className="auth__card" aria-labelledby="login-title">
          <h2 id="login-title">Your account</h2>

          <form className="auth__form" onSubmit={handleSubmit} noValidate>
            <div className="auth__group">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </div>

            <PasswordField
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
            />

            {error ? (
              <p className="auth__error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="auth__button"
              disabled={loading || !username || !password}
            >
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="auth__help">
            New here? <Link to="/signup" className="auth__link">Create an account</Link>.
            Field officer accounts are created by your administrator.
          </p>
        </section>
      </div>
    </div>
  );
}

export default Login;
