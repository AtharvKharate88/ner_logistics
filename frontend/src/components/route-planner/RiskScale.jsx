import { formatScore } from "../../utils/routeFormat";
import "./RiskScale.css";

const place = (value) => `${Math.min(100, Math.max(0, value))}%`;

/** A 0-100 risk bar with markers for a route's average and riskiest stretch. */
function RiskScale({ average, peak }) {
  const hasAverage = Number.isFinite(average);
  const hasPeak = Number.isFinite(peak);
  if (!hasAverage && !hasPeak) return null;

  return (
    <div className="risk-scale">
      <div
        className="risk-scale__bar"
        role="img"
        aria-label={`On a 0 to 100 scale, average ${formatScore(average)} and riskiest stretch ${formatScore(peak)}`}
      >
        {hasAverage ? <span className="risk-scale__mark" style={{ left: place(average) }} /> : null}
        {hasPeak ? <span className="risk-scale__mark risk-scale__mark--peak" style={{ left: place(peak) }} /> : null}
      </div>
      <div className="risk-scale__ends" aria-hidden="true">
        <span>0</span>
        <span>▼ average, ▲ peak</span>
        <span>100</span>
      </div>
    </div>
  );
}

export default RiskScale;
