import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../services/api";

import "./FieldOfficerLogin.css";

function FieldOfficerLogin() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Incorrect username or password.");
      }

      if (data.user?.role !== "FIELD_OFFICER") {
        throw new Error("This login is only for field officers.");
      }

      localStorage.setItem("ner_token", data.token);
      localStorage.setItem("ner_user", JSON.stringify(data.user));

      navigate("/dashboard");
    } catch (requestError) {
      const message = String(requestError?.message || "");
      setError(
        message.toLowerCase().includes("failed to fetch")
          ? "Can't reach the server. Check your connection and try again."
          : message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="field-login">
      <div className="field-login__container">
        <section className="field-login__info">
          <h1>Field officer login</h1>

          <p className="field-login__description">
            For officers reporting road problems across North-East India.
            Accounts are created by your administrator.
          </p>

          <p className="field-login__list-title">After you log in you can</p>
          <ul className="field-login__list">
            <li>Report a landslide, flood or damaged road with a photo and GPS location.</li>
            <li>See the reports you have filed and their status.</li>
            <li>Help travellers: reports near a planned route appear on that route.</li>
          </ul>
        </section>

        <section className="field-login__card" aria-labelledby="login-title">
          <h2 id="login-title">Log in</h2>

          <form className="field-login__form" onSubmit={handleSubmit} noValidate>
            <div className="field-login__group">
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

            <div className="field-login__group">
              <label htmlFor="password">Password</label>
              <div className="field-login__password">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="field-login__toggle"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-pressed={showPassword}
                  aria-controls="password"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error ? (
              <p className="field-login__error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="field-login__button"
              disabled={loading || !username || !password}
            >
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="field-login__help">
            No account yet? Ask your administrator to create one for you.
          </p>
        </section>
      </div>
    </div>
  );
}

export default FieldOfficerLogin;
