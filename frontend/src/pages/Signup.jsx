import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { apiRequest } from "../services/api";
import { homeFor } from "../utils/auth";
import PasswordField from "../components/PasswordField";
import Backdrop from "../components/Backdrop";
import "./Auth.css";

function Signup() {
  const { user, signIn } = useAuth();

  const [form, setForm] = useState({ name: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to={homeFor(user.role)} replace />;
  }

  const update = (field) => (value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/api/auth/register", { method: "POST", body: form });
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
          <h1>Create an account</h1>

          <p className="auth__description">
            You can plan routes without one. An account keeps your own history of
            the trips you search.
          </p>
        </section>

        <section className="auth__card" aria-labelledby="signup-title">
          <h2 id="signup-title">Sign up</h2>

          <form className="auth__form" onSubmit={handleSubmit} noValidate>
            <div className="auth__group">
              <label htmlFor="name">Your name</label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(event) => update("name")(event.target.value)}
                required
              />
            </div>

            <div className="auth__group">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                value={form.username}
                onChange={(event) => update("username")(event.target.value)}
                required
              />
            </div>

            <PasswordField
              value={form.password}
              onChange={update("password")}
              autoComplete="new-password"
            />

            {error ? (
              <p className="auth__error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="auth__button"
              disabled={loading || !form.name || !form.username || !form.password}
            >
              {loading ? "Creating your account…" : "Sign up"}
            </button>
          </form>

          <p className="auth__help">
            Password: at least 8 characters. Already have an account?{" "}
            <Link to="/login" className="auth__link">Log in</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}

export default Signup;
