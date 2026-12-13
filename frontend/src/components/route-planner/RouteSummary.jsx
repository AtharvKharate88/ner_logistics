import {
  formatDistance,
  formatDuration,
  formatRouteName,
  formatScore,
  normalizeRiskLevel,
} from "../../utils/routeFormat";
import RiskScale from "./RiskScale";

const LEVEL_LABEL = { LOW: "Low", MEDIUM: "Medium", HIGH: "High", UNKNOWN: "No data" };

/** The planner's side list: pick a route and see its risk figures. */
function RouteSummary({ routes, recommendedRouteId, selectedRouteId, onSelect }) {
  const selected = routes.find((route) => route.routeId === selectedRouteId) || routes[0];
  const risk = selected.risk || {};

  return (
    <div className="route-summary">
      <ul className="route-summary__list">
        {routes.map((route) => {
          const level = normalizeRiskLevel(route.risk?.level);
          return (
            <li key={route.routeId}>
              <button
                type="button"
                className="route-summary__route"
                aria-pressed={route.routeId === selected.routeId}
                onClick={() => onSelect(route.routeId)}
              >
                <span className="route-summary__name">
                  {formatRouteName(route.routeId)}
                  {route.routeId === recommendedRouteId ? <small>Recommended</small> : null}
                </span>
                <span className="route-summary__meta">
                  {formatDistance(route.distanceKm)}, {formatDuration(route.estimatedTimeHours)}
                </span>
                <span className={`route-summary__level is-${level.toLowerCase()}`}>
                  {LEVEL_LABEL[level] || level}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <h3>Risk on {formatRouteName(selected.routeId)}</h3>
      <dl className="route-summary__figures">
        <div>
          <dt>Average</dt>
          <dd>{formatScore(risk.score)}</dd>
        </div>
        <div>
          <dt>Riskiest stretch</dt>
          <dd>{formatScore(risk.maxScore)}</dd>
        </div>
        <div>
          <dt>High-risk segments</dt>
          <dd>{Number.isFinite(risk.highRiskSegmentCount) ? risk.highRiskSegmentCount : "N/A"}</dd>
        </div>
      </dl>
      <RiskScale average={risk.score} peak={risk.maxScore} />
    </div>
  );
}

export default RouteSummary;
