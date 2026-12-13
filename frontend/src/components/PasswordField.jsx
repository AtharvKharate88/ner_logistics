import { useState } from "react";

/** Password input with a show/hide toggle. Styled by pages/Auth.css. */
function PasswordField({ value, onChange, autoComplete }) {
  const [shown, setShown] = useState(false);

  return (
    <div className="auth__group">
      <label htmlFor="password">Password</label>
      <div className="auth__password">
        <input
          id="password"
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
        />
        <button
          type="button"
          className="auth__toggle"
          onClick={() => setShown((current) => !current)}
          aria-pressed={shown}
          aria-controls="password"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

export default PasswordField;
