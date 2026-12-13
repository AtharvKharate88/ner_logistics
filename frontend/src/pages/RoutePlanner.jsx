import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Loading from "../components/Loading";
import RouteForm from "../components/route-planner/RouteForm";
import RouteMap from "../components/route-planner/RouteMap";
import RouteSummary from "../components/route-planner/RouteSummary";

import { planRoute } from "../services/api";
import {
  formatDistance,
  formatDuration,
  formatRouteName,
  friendlyApiError,
} from "../utils/routeFormat";

import "./RoutePlanner.css";

// Today's date as YYYY-MM-DD in the user's own time zone.
function todayIso() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

const INITIAL_FORM = {
  origin: "",
  destination: "",
  departureDate: todayIso(),
  cargoType: "medicine",
  vehicleType: "Truck",
  weight: "500",
};

function validateForm(values) {
  const errors = {};

  if (!values.origin) {
    errors.origin = "Origin is required.";
  }

  if (!values.destination) {
    errors.destination = "Destination is required.";
  }

  if (
    values.origin &&
    values.destination &&
    values.origin.trim().toLowerCase() ===
      values.destination.trim().toLowerCase()
  ) {
    errors.destination =
      "Origin and destination must be different.";
  }

  if (!values.departureDate) {
    errors.departureDate =
      "Departure date is required.";
  }

  if (!values.cargoType) {
    errors.cargoType =
      "Cargo type is required.";
  }

  if (!values.vehicleType) {
    errors.vehicleType =
      "Vehicle type is required.";
  }

  const weight = Number(values.weight);

  if (
    values.weight === "" ||
    values.weight === null ||
    values.weight === undefined
  ) {
    errors.weight =
      "Weight is required.";
  } else if (
    !Number.isFinite(weight) ||
    weight <= 0
  ) {
    errors.weight =
      "Weight must be a number greater than 0.";
  }

  return errors;
}

function RoutePlanner() {
  const navigate = useNavigate();

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [errors, setErrors] =
    useState({});

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [routeData, setRouteData] =
    useState(null);

  // Which route the map highlights; the recommended one until another is picked.
  const [pickedRouteId, setPickedRouteId] =
    useState(null);

  const selectedRouteId =
    pickedRouteId || routeData?.recommendedRouteId || null;

  const recommendedRoute =
    routeData?.routes?.find(
      (route) => route.routeId === routeData.recommendedRouteId
    ) || routeData?.routes?.[0] || null;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: undefined,
    }));
  };

  const runPlan = async () => {
    const nextErrors =
      validateForm(form);

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    setLoading(true);
    setError("");
    setPickedRouteId(null);

    try {
      const payload = {
        origin: form.origin,
        destination: form.destination,
        departureDate: form.departureDate,
        cargoType: form.cargoType,
        weight: Number(form.weight),
        vehicleType: form.vehicleType,
      };

      const response =
        await planRoute(payload);

      setRouteData(response);
    } catch (requestError) {
      setRouteData(null);

      setError(
        friendlyApiError(requestError)
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (loading) return;

    runPlan();
  };

  return (
    <div className="route-planner">

      <div className="route-planner__body">

        <main className="route-planner__main">

          <header className="route-planner__header">

            <h1>
              Route planner
            </h1>

            <p className="route-planner__subtitle">
              Find up to three road routes between two towns and see
              how risky each one is on your travel date.
            </p>

          </header>

          {error ? (
            <div
              className="route-planner__error"
              role="alert"
            >
              <div>
                <h2>
                  We couldn't plan this trip
                </h2>

                <p>
                  {error}
                </p>
              </div>

              <button
                type="button"
                onClick={runPlan}
                disabled={loading}
              >
                Try again
              </button>
            </div>
          ) : null}

          {routeData?.demoFallback ? (
            <div
              className="route-planner__demo"
              role="status"
            >
              <div>
                <strong>
                  Showing sample routes
                </strong>

                <p>
                  The route engine isn't running, so these are
                  approximate sample routes, not real results.
                  Start the route engine and search again.
                </p>
              </div>
            </div>
          ) : null}

          <div className="route-planner__workspace">

            <RouteForm
              values={form}
              errors={errors}
              loading={loading}
              onChange={handleChange}
              onSubmit={handleSubmit}
            />

            <div className="route-planner__map-panel">

              <RouteMap
                routes={routeData?.routes || []}
                selectedRouteId={selectedRouteId}
                recommendedRouteId={
                  routeData?.recommendedRouteId || null
                }
                originLabel={
                  routeData?.origin || form.origin
                }
                destinationLabel={
                  routeData?.destination ||
                  form.destination
                }
                originCoordinates={
                  routeData?.originCoordinates || null
                }
                destinationCoordinates={
                  routeData?.destinationCoordinates || null
                }
              />

              {loading ? (
                <Loading
                  fullPage
                  message="Finding routes…"
                  detail="Searching the road network and looking up risk for every road segment. This usually takes 5 to 15 seconds."
                />
              ) : null}

            </div>

            <aside className="route-planner__results" aria-label="Results">
              {routeData?.routes?.length ? (
                <>
                  <section
                    className="route-planner__analysis-cta"
                  >

                    <div
                      className="route-planner__analysis-content"
                    >

                      <h2>
                        {routeData.routes.length === 1
                          ? "1 route found"
                          : `${routeData.routes.length} routes found`}
                      </h2>

                      {recommendedRoute ? (
                        <p>
                          {formatRouteName(recommendedRoute.routeId)} is
                          recommended: {formatDistance(recommendedRoute.distanceKm)},
                          about {formatDuration(recommendedRoute.estimatedTimeHours)}.
                          Compare all routes to see their risk along the way and
                          any incidents reported nearby.
                        </p>
                      ) : null}

                    </div>

                    <button
                      type="button"
                      className="route-planner__analysis-button"

                      //Also send routeData to risk-prediction page
                      onClick={() =>
                        navigate("/risk-prediction", {
                          state: {
                            routeData,
                          },
                        })
                      }
                    >
                      Compare route risk
                    </button>

                  </section>

                  <RouteSummary
                    routes={routeData.routes}
                    recommendedRouteId={routeData.recommendedRouteId}
                    selectedRouteId={selectedRouteId}
                    onSelect={setPickedRouteId}
                  />
                </>
              ) : (
                <div className="route-planner__placeholder">
                  <h2>Your routes</h2>
                  <p>
                    Up to three routes appear here with their distance, driving
                    time and risk.
                  </p>
                </div>
              )}
            </aside>

          </div>

        </main>

      </div>

    </div>
  );
}

export default RoutePlanner;