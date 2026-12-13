import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { getRouteHistory } from "../services/routeApi";
import {
    formatCargo,
    formatPlace,
    formatRouteName,
    formatTripDate,
    formatVehicle,
} from "../utils/routeFormat";
import "./RouteHistory.css";

function formatDate(date) {
    if (!date) return "Date unavailable";

    const parsed = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return date;
    }

    return parsed.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatCreatedAt(value) {
    if (!value) return "Unknown";

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return "Unknown";
    }

    return parsed.toLocaleString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function RouteHistoryCard({ route }) {
    return (
        <article className="route-history__card">
            <div className="route-history__card-header">
                <div className="route-history__route">
                    <span className="route-history__location">
                        {route.origin ? formatPlace(route.origin) : "Unknown origin"}
                    </span>

                    <span className="route-history__arrow" aria-hidden="true">
                        →
                    </span>

                    <span className="route-history__location">
                        {route.destination ? formatPlace(route.destination) : "Unknown destination"}
                    </span>
                </div>

                <span className="route-history__date">
                    Travel date {route.departureDate ? formatTripDate(route.departureDate) : formatDate(route.departureDate)}
                </span>
            </div>

            <div className="route-history__divider" />

            <div className="route-history__details">
                <div className="route-history__detail">
                    <span className="route-history__label">Cargo</span>
                    <span className="route-history__value">
                        {route.cargoType ? formatCargo(route.cargoType) : "Not specified"}
                    </span>
                </div>

                <div className="route-history__detail">
                    <span className="route-history__label">Weight</span>
                    <span className="route-history__value">
                        {route.weight !== null && route.weight !== undefined
                            ? `${route.weight} kg`
                            : "Not specified"}
                    </span>
                </div>

                <div className="route-history__detail">
                    <span className="route-history__label">Vehicle</span>
                    <span className="route-history__value">
                        {route.vehicleType ? formatVehicle(route.vehicleType) : "Not specified"}
                    </span>
                </div>

                <div className="route-history__detail">
                    <span className="route-history__label">Recommended</span>
                    <span className="route-history__recommendation">
                        {route.recommendedRouteId ? formatRouteName(route.recommendedRouteId) : "None"}
                    </span>
                </div>
            </div>

            <div className="route-history__footer">
                <span>Searched {formatCreatedAt(route.createdAt)}</span>
            </div>
        </article>
    );
}

export default function RouteHistory() {
    const { user } = useAuth();

    if (!user) {
        return (
            <main className="route-history">
                <div className="route-history__container">
                    <section className="route-history__state">
                        <h2>Log in to see your history</h2>
                        <p>Trips you plan while logged in are saved to your account.</p>
                        <Link
                            to="/login"
                            state={{ from: "/route-history" }}
                            className="route-history__retry"
                        >
                            Log in
                        </Link>
                    </section>
                </div>
            </main>
        );
    }

    // Keyed by account, so one person's list is never shown to the next.
    return <HistoryList key={user.id} isAdmin={user.role === "ADMIN"} />;
}

function HistoryList({ isAdmin }) {
    const [routes, setRoutes] = useState([]);
    const [status, setStatus] = useState("loading");
    const [errorMessage, setErrorMessage] = useState("");

    // Fetches history; state is only set after the request settles.
    async function fetchHistory() {
        try {
            const history = await getRouteHistory();
            setRoutes(history);
            setStatus("success");
        } catch (error) {
            setRoutes([]);
            setErrorMessage(
                error?.message ||
                "Check that the server is running, then try again.",
            );
            setStatus("error");
        }
    }

    // "Try again" button: show the loading state, then fetch.
    function retryHistory() {
        setStatus("loading");
        setErrorMessage("");
        fetchHistory();
    }

    useEffect(() => {
        let active = true;

        getRouteHistory()
            .then((history) => {
                if (!active) return;
                setRoutes(history);
                setStatus("success");
            })
            .catch((error) => {
                if (!active) return;
                setErrorMessage(
                    error?.message ||
                    "Check that the server is running, then try again.",
                );
                setStatus("error");
            });

        return () => {
            active = false;
        };
    }, []);

    return (
        <main className="route-history">
            <div className="route-history__container">
                <header className="route-history__header">
                    <div>
                        <h1>History</h1>
                        <p className="route-history__subtitle">
                            {isAdmin
                                ? "All trips searched in the route planner, newest first."
                                : "Trips you searched while logged in, newest first."}
                        </p>
                    </div>

                    {status === "success" && routes.length > 0 && (
                        <span className="route-history__count">
                            {routes.length} {routes.length === 1 ? "trip" : "trips"}
                        </span>
                    )}
                </header>

                {status === "loading" && (
                    <section className="route-history__state" role="status">
                        <div className="route-history__spinner" aria-hidden="true" />
                        <h2>Loading history…</h2>
                    </section>
                )}

                {status === "error" && (
                    <section className="route-history__state route-history__state--error">
                        <h2>We couldn't load your history</h2>

                        <p>{errorMessage}</p>

                        <button
                            type="button"
                            className="route-history__retry"
                            onClick={retryHistory}
                        >
                            Try again
                        </button>
                    </section>
                )}

                {status === "success" && routes.length === 0 && (
                    <section className="route-history__state">
                        <h2>No trips yet</h2>

                        <p>
                            Trips you search while logged in are saved here.
                        </p>

                        <Link to="/route-planner" className="route-history__retry">
                            Plan a route
                        </Link>
                    </section>
                )}

                {status === "success" && routes.length > 0 && (
                    <section
                        className="route-history__list"
                        aria-label="Previously planned routes"
                    >
                        {routes.map((route, index) => (
                            <RouteHistoryCard
                                key={`${route.createdAt}-${route.origin}-${route.destination}-${index}`}
                                route={route}
                            />
                        ))}
                    </section>
                )}
            </div>
        </main>
    );
}