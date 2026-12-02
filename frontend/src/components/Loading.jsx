import "./Loading.css";

/**
 * Shared loading indicator for long-running API work (route planning, etc.).
 */
function Loading({
  message = "Loading…",
  detail = "",
  fullPage = false,
}) {
  return (
    <div
      className={`loading${fullPage ? " loading--full" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="loading__panel">
        <span className="loading__spinner" aria-hidden="true" />
        <p className="loading__message">{message}</p>
        {detail ? <p className="loading__detail">{detail}</p> : null}
      </div>
    </div>
  );
}

export default Loading;
