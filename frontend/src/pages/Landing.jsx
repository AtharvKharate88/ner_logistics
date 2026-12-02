import { Link } from "react-router-dom";
import "./Landing.css";

/*
 * Example result shown on the landing page.
 * A real response from the planner: Guwahati -> Shillong, 15 Jul 2025.
 */
const EXAMPLE_ROUTES = [
  { id: "Route 1", distance: "97 km", time: "1h 32m", score: 62, level: "High", recommended: true },
  { id: "Route 2", distance: "185 km", time: "3h 27m", score: 70, level: "High" },
  { id: "Route 3", distance: "246 km", time: "4h 30m", score: 67, level: "High" },
];

const FACTS = [
  { value: "22,600", label: "road segments with a risk score" },
  { value: "365", label: "days of 2025 rainfall" },
  { value: "351", label: "recorded landslides, 2007–2016" },
  { value: "8", label: "North-East states covered" },
];

const RISK_FACTORS = [
  "Rain in the last 1, 3 and 7 days",
  "Elevation",
  "Slope",
  "Past landslides within 5 km",
  "Past landslides within 10 km",
];

const DATA_SOURCES = [
  {
    name: "OpenStreetMap",
    detail: "Road network: highways, district roads and their connections.",
  },
  {
    name: "IMD gridded rainfall",
    detail: "Daily rainfall on a 0.25° grid (about 27 km) for every day of 2025.",
  },
  {
    name: "Elevation model (DEM)",
    detail: "Height above sea level, used to work out how steep each road is.",
  },
  {
    name: "NASA Global Landslide Catalog",
    detail: "Location and date of past landslides in the region.",
  },
];

function IconRoute() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="6" cy="6" r="2.15" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="18" cy="18" r="2.15" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 7.4c4.2 0 3.8 9.2 8 9.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5 19 7v5.2c0 4.3-2.9 6.9-7 8.3-4.1-1.4-7-4-7-8.3V7l7-3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M12 8.5v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="15.4" r="0.85" fill="currentColor" />
    </svg>
  );
}

function IconFlag() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 20.5V4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M6 4.5h10.5l-2 3.75 2 3.75H6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Landing() {
  return (
    <div className="landing">
      {/* Intro */}
      <section className="landing__hero">
        <div className="landing__container landing__hero-grid">
          <div className="landing__hero-copy">
            <p className="landing__kicker">Road risk planner for North-East India</p>

            <h1>Plan safer road trips through the hills</h1>

            <p className="landing__lede">
              Pick two places and a travel date. You get up to three routes, each with
              its distance, travel time and a risk score built from rainfall, slope
              and past landslides along the way.
            </p>

            <div className="landing__actions">
              <Link to="/route-planner" className="landing__button landing__button--primary">
                Plan a route
              </Link>
              <a href="#how-it-works" className="landing__button landing__button--ghost">
                How risk is scored
              </a>
            </div>
          </div>

          <figure className="landing__example" aria-labelledby="example-caption">
            <div className="landing__example-head">
              <div>
                <p className="landing__example-trip">
                  Guwahati <span aria-hidden="true">→</span> Shillong
                </p>
                <p className="landing__example-date">Departing 15 July 2025</p>
              </div>
              <span className="landing__example-tag">Example result</span>
            </div>

            <table className="landing__example-table">
              <thead>
                <tr>
                  <th scope="col">Route</th>
                  <th scope="col" className="is-num">Distance</th>
                  <th scope="col" className="is-num">Time</th>
                  <th scope="col" className="is-num">Risk</th>
                </tr>
              </thead>
              <tbody>
                {EXAMPLE_ROUTES.map((route) => (
                  <tr key={route.id} className={route.recommended ? "is-recommended" : ""}>
                    <td>
                      <span className="landing__example-route">{route.id}</span>
                      {route.recommended ? (
                        <span className="landing__example-pick">Recommended</span>
                      ) : null}
                    </td>
                    <td className="is-num">{route.distance}</td>
                    <td className="is-num">{route.time}</td>
                    <td className="is-num">
                      <span className="landing__risk landing__risk--high">
                        {route.score} · {route.level}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <figcaption id="example-caption" className="landing__example-note">
              Mid-July is peak monsoon, so all three routes pass through high-risk
              stretches. Route 1 is recommended because it is both the shortest and
              has the lowest average risk.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Facts */}
      <section className="landing__facts" aria-label="Coverage">
        <dl className="landing__container landing__facts-list">
          {FACTS.map((fact) => (
            <div key={fact.label} className="landing__fact">
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* What you can do */}
      <section className="landing__section">
        <div className="landing__container">
          <h2 className="landing__section-title">What you can do</h2>

          <div className="landing__features">
            <article className="landing__feature">
              <span className="landing__feature-icon"><IconRoute /></span>
              <h3>Find routes between towns</h3>
              <p>
                Choose from Guwahati, Shillong, Imphal, Kohima, Itanagar and Aizawl.
                The planner returns the shortest route and up to two alternatives
                that use different roads.
              </p>
              <Link to="/route-planner" className="landing__link">
                Open the route planner
              </Link>
            </article>

            <article className="landing__feature">
              <span className="landing__feature-icon"><IconShield /></span>
              <h3>Compare risk on your travel date</h3>
              <p>
                See each route's average risk, its riskiest stretch and how many
                high-risk segments it crosses, side by side on a map.
              </p>
              <Link to="/route-planner" className="landing__link">
                Plan a route to compare
              </Link>
            </article>

            <article className="landing__feature">
              <span className="landing__feature-icon"><IconFlag /></span>
              <h3>Report problems on the road</h3>
              <p>
                Field officers can log landslides, floods and road damage with a
                photo and GPS location. Reports near a route appear on its card.
              </p>
              <Link to="/field-officer/login" className="landing__link">
                Field officer login
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="landing__section landing__section--tinted">
        <div className="landing__container landing__how">
          <div className="landing__how-intro">
            <h2 className="landing__section-title">How a route gets its risk score</h2>
            <p>
              Every road segment has a score from 0 to 100 for each day of the year.
              The score shows how unusual that day's conditions are compared with
              the rest of the year. Higher means rarer, more dangerous conditions.
            </p>

            <p className="landing__factors-label">The score looks at</p>
            <ul className="landing__factors">
              {RISK_FACTORS.map((factor) => (
                <li key={factor}>{factor}</li>
              ))}
            </ul>
          </div>

          <ol className="landing__steps">
            <li>
              <h3>You pick a trip and a date</h3>
              <p>Origin, destination, departure date, plus your vehicle and cargo.</p>
            </li>
            <li>
              <h3>The planner finds up to three routes</h3>
              <p>
                The shortest road route first, then alternatives that avoid the
                roads already used.
              </p>
            </li>
            <li>
              <h3>Each road segment is looked up for that date</h3>
              <p>
                Scores of 80 and above are high risk, 50 to 79 medium, and below
                50 low.
              </p>
            </li>
            <li>
              <h3>One route is recommended</h3>
              <p>
                Distance and average risk count equally. A route's level shows its
                riskiest stretch, so check it even when a route is recommended.
              </p>
            </li>
          </ol>
        </div>
      </section>

      {/* Data sources */}
      <section className="landing__section">
        <div className="landing__container">
          <h2 className="landing__section-title">Where the data comes from</h2>

          <ul className="landing__sources">
            {DATA_SOURCES.map((source) => (
              <li key={source.name}>
                <h3>{source.name}</h3>
                <p>{source.detail}</p>
              </li>
            ))}
          </ul>

          <p className="landing__note">
            Risk scores help with planning; they don't confirm whether a road is
            open. Dates after 2025 use the same calendar day from 2025, so check
            local road and weather updates before you travel.
          </p>
        </div>
      </section>

      {/* Field officers */}
      <section className="landing__section landing__section--compact">
        <div className="landing__container">
          <div className="landing__officers">
            <div>
              <h2>Working in the field?</h2>
              <p>
                Log in with the account your administrator created to report
                incidents and see your recent reports.
              </p>
            </div>
            <Link to="/field-officer/login" className="landing__button landing__button--secondary">
              Field officer login
            </Link>
          </div>
        </div>
      </section>

      <footer className="landing__footer">
        <div className="landing__container landing__footer-inner">
          <div>
            <strong>NER Logistics</strong>
            <p>Route planning with environmental risk for North-East India.</p>
          </div>
          <p className="landing__footer-credits">
            Map data © OpenStreetMap contributors · Rainfall: IMD · Landslides: NASA
          </p>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
