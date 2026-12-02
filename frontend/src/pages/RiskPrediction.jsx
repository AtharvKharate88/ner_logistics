import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import RouteMap from "../components/route-planner/RouteMap";

import {
  formatCargo,
  formatDistance,
  formatDuration,
  formatPlace,
  formatRouteName,
  formatTripDate,
  formatVehicle,
  normalizeRiskLevel,
} from "../utils/routeFormat";

import "./RiskPrediction.css";

const LEVEL_LABEL = {
  LOW: "Low risk",
  MEDIUM: "Medium risk",
  HIGH: "High risk",
  UNKNOWN: "Risk unknown",
};

function formatScore(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  // Scores are percentiles below 100; don't round 99.6 up to a perfect 100.
  if (number >= 99.5 && number < 100) return number.toFixed(1);
  return String(Math.round(number));
}

function levelClass(level) {
  return `risk-pill risk-pill--${level.toLowerCase()}`;
}

/** Plain-language reasons built from the route numbers themselves. */
function buildReasons(recommended, routes) {
  if (!recommended) return [];

  const reasons = [];
  const others = routes.filter((route) => route.routeId !== recommended.routeId);
  const distances = routes.map((route) => route.distanceKm).filter(Number.isFinite);
  const scores = routes.map((route) => route.risk?.score).filter(Number.isFinite);
  const highCounts = routes
    .map((route) => route.risk?.highRiskSegmentCount)
    .filter(Number.isFinite);

  const shortest = Math.min(...distances);
  if (Number.isFinite(recommended.distanceKm)) {
    if (recommended.distanceKm <= shortest) {
      reasons.push(
        others.length
          ? `Shortest of the ${routes.length} routes (${formatDistance(recommended.distanceKm)}).`
          : `The only route found (${formatDistance(recommended.distanceKm)}).`
      );
    } else {
      reasons.push(
        `${formatDistance(recommended.distanceKm - shortest)} longer than the shortest route, but safer overall.`
      );
    }
  }

  const score = recommended.risk?.score;
  if (Number.isFinite(score) && others.length && score <= Math.min(...scores)) {
    reasons.push(`Lowest average risk (${formatScore(score)} out of 100).`);
  }

  const highCount = recommended.risk?.highRiskSegmentCount;
  if (Number.isFinite(highCount) && others.length && highCount < Math.max(...highCounts)) {
    reasons.push(`Fewer high-risk road segments (${highCount}) than at least one alternative.`);
  }

  const coverage = recommended.risk?.coveragePercent;
  if (Number.isFinite(coverage)) {
    reasons.push(`Risk data is available for ${Math.round(coverage)}% of its road segments.`);
  }

  return reasons;
}

function RiskPrediction() {
  const location = useLocation();
  const navigate = useNavigate();

  // Route data handed over from the route planner.
  const routeData = location.state?.routeData || null;
  const routes = Array.isArray(routeData?.routes) ? routeData.routes : [];

  const [selectedRouteId, setSelectedRouteId] = useState(
    routeData?.recommendedRouteId || routes[0]?.routeId || null
  );

  if (!routes.length) {
    return (
      <div className="risk-prediction">
        <main className="risk-prediction__main">
          <section className="risk-prediction__empty">
            <h1>No routes to compare yet</h1>
            <p>
              Plan a trip first. You'll see each route's risk here, side by side
              on a map.
            </p>
            <Link to="/route-planner" className="risk-prediction__button">
              Plan a route
            </Link>
          </section>
        </main>
      </div>
    );
  }

  const recommendedRouteId = routeData.recommendedRouteId;
  const recommendedRoute =
    routes.find((route) => route.routeId === recommendedRouteId) || null;
  const selectedRoute =
    routes.find((route) => route.routeId === selectedRouteId) || routes[0];
  const selectedIncidents = Array.isArray(selectedRoute?.currentIncidents)
    ? selectedRoute.currentIncidents
    : [];
  const reasons = buildReasons(recommendedRoute, routes);
  const recommendedLevel = normalizeRiskLevel(recommendedRoute?.risk?.level);

  return (
    <div className="risk-prediction">
      <main className="risk-prediction__main">
        {/* Header */}
        <header className="risk-prediction__header">
          <div>
            <p className="risk-prediction__context">Risk prediction</p>
            <h1>
              {formatPlace(routeData.origin)}
              <span aria-hidden="true"> → </span>
              <span className="visually-hidden"> to </span>
              {formatPlace(routeData.destination)}
            </h1>
            <p className="risk-prediction__trip">
              Departing {formatTripDate(routeData.departureDate)}
              <span aria-hidden="true"> · </span>
              {formatCargo(routeData.cargoType)}
              {Number.isFinite(Number(routeData.weight)) ? `, ${routeData.weight} kg` : ""}
              <span aria-hidden="true"> · </span>
              {formatVehicle(routeData.vehicleType)}
            </p>
          </div>

          <button
            type="button"
            className="risk-prediction__back"
            onClick={() => navigate("/route-planner")}
          >
            Plan another trip
          </button>
        </header>

        {routeData.demoFallback ? (
          <p className="risk-prediction__notice" role="status">
            These are sample routes because the route engine wasn't running.
            The risk figures below are not real.
          </p>
        ) : null}

        {/* Map */}
        <section className="risk-prediction__panel risk-prediction__map-section">
          <div className="risk-prediction__section-heading">
            <h2>Map</h2>
            <div className="risk-prediction__legend" aria-label="Map legend">
              <span>
                <i className="risk-prediction__legend-line risk-prediction__legend-line--selected" />
                Selected route
              </span>
              <span>
                <i className="risk-prediction__legend-line risk-prediction__legend-line--high" />
                High risk
              </span>
              <span>
                <i className="risk-prediction__legend-line risk-prediction__legend-line--medium" />
                Medium
              </span>
              <span>
                <i className="risk-prediction__legend-line risk-prediction__legend-line--low" />
                Low
              </span>
            </div>
          </div>

          <div className="risk-prediction__map">
            <RouteMap
              routes={routes}
              selectedRouteId={selectedRouteId}
              recommendedRouteId={recommendedRouteId}
              originLabel={formatPlace(routeData.origin)}
              destinationLabel={formatPlace(routeData.destination)}
              originCoordinates={routeData.originCoordinates}
              destinationCoordinates={routeData.destinationCoordinates}
            />
          </div>
        </section>

        {/* Route comparison */}
        <section aria-labelledby="routes-title">
          <div className="risk-prediction__section-heading">
            <h2 id="routes-title">Routes</h2>
            <p>Select a route to show it on the map.</p>
          </div>

          <div className="risk-prediction__route-grid">
            {routes.map((route) => {
              const isSelected = route.routeId === selectedRoute?.routeId;
              const isRecommended = route.routeId === recommendedRouteId;
              const level = normalizeRiskLevel(route?.risk?.level);
              const incidents = Array.isArray(route.currentIncidents)
                ? route.currentIncidents
                : [];

              return (
                <button
                  type="button"
                  key={route.routeId}
                  className={`risk-prediction__route-card${
                    isSelected ? " is-selected" : ""
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedRouteId(route.routeId)}
                >
                  <div className="risk-prediction__route-card-header">
                    <div className="risk-prediction__route-name">
                      <strong>{formatRouteName(route.routeId)}</strong>
                      {isRecommended ? (
                        <span className="risk-prediction__recommended">Recommended</span>
                      ) : null}
                    </div>
                    <span className={levelClass(level)}>{LEVEL_LABEL[level] || level}</span>
                  </div>

                  <dl className="risk-prediction__metrics">
                    <div>
                      <dt>Distance</dt>
                      <dd>{formatDistance(route.distanceKm)}</dd>
                    </div>
                    <div>
                      <dt>Driving time</dt>
                      <dd>{formatDuration(route.estimatedTimeHours)}</dd>
                    </div>
                    <div>
                      <dt>Average risk</dt>
                      <dd>
                        {formatScore(route.risk?.score)}
                        <small> / 100</small>
                      </dd>
                    </div>
                    <div>
                      <dt>Riskiest stretch</dt>
                      <dd>
                        {formatScore(route.risk?.maxScore)}
                        <small> / 100</small>
                      </dd>
                    </div>
                  </dl>

                  <p className="risk-prediction__route-detail">
                    {Number.isFinite(route.risk?.highRiskSegmentCount)
                      ? `${route.risk.highRiskSegmentCount} high-risk segments`
                      : "High-risk segments unknown"}
                    <span aria-hidden="true"> · </span>
                    {Number.isFinite(route.risk?.coveragePercent)
                      ? `risk data for ${Math.round(route.risk.coveragePercent)}% of the route`
                      : "no risk data"}
                  </p>

                  <p
                    className={`risk-prediction__route-incidents${
                      incidents.length ? " has-incidents" : ""
                    }`}
                  >
                    {incidents.length
                      ? `${incidents.length} incident${incidents.length === 1 ? "" : "s"} reported nearby`
                      : "No incidents reported nearby"}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Why recommended + how to read */}
        <div className="risk-prediction__explain">
          {recommendedRoute ? (
            <section className="risk-prediction__panel" aria-labelledby="why-title">
              <h2 id="why-title">
                Why {formatRouteName(recommendedRoute.routeId)} is recommended
              </h2>
              <ul className="risk-prediction__reasons">
                {reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              {recommendedLevel === "HIGH" ? (
                <p className="risk-prediction__caution">
                  It still has high-risk stretches. Check local road and weather
                  updates before you set off.
                </p>
              ) : null}
            </section>
          ) : null}

          <section className="risk-prediction__panel" aria-labelledby="read-title">
            <h2 id="read-title">How to read these numbers</h2>
            <dl className="risk-prediction__key">
              <div>
                <dt>Average risk</dt>
                <dd>
                  The mean score of all road segments on the route, from 0 to 100.
                  Together with distance, it decides the recommendation.
                </dd>
              </div>
              <div>
                <dt>Riskiest stretch</dt>
                <dd>
                  The highest single segment score. The route's risk level comes
                  from this: 80 and above is high, 50 to 79 medium, below 50 low.
                </dd>
              </div>
              <div>
                <dt>What the score means</dt>
                <dd>
                  How unusual rainfall, slope and past landslides are for that day
                  compared with the rest of the year. It is a planning aid, not a
                  forecast that the road will be blocked.
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Incidents on the selected route */}
        {selectedIncidents.length > 0 ? (
          <section className="risk-prediction__panel" aria-labelledby="incidents-title">
            <h2 id="incidents-title">
              Incidents near {formatRouteName(selectedRoute.routeId)}
            </h2>
            <p className="risk-prediction__panel-intro">
              Reported by field officers.
            </p>

            <ul className="risk-prediction__incident-list">
              {selectedIncidents.map((incident) => (
                <li key={incident.incidentId} className="risk-prediction__incident">
                  <div className="risk-prediction__incident-head">
                    <strong>{String(incident.type || "Incident").replace(/_/g, " ").toLowerCase()}</strong>
                    <span className={`risk-prediction__severity risk-prediction__severity--${String(incident.severity || "").toLowerCase()}`}>
                      {String(incident.severity || "Unknown").toLowerCase()}
                    </span>
                  </div>
                  {incident.description ? <p>{incident.description}</p> : null}
                  <p className="risk-prediction__incident-distance">
                    {incident.distanceFromRouteKm === 0
                      ? "On the route"
                      : `${incident.distanceFromRouteKm} km from the route`}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}

export default RiskPrediction;
