import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Backdrop from "../components/Backdrop";
import hillside from "../assets/hillside.svg";
import terrain from "../assets/terrain.jpg";
import { motionAllowed } from "../motion/motion";
import { useReveal } from "../motion/useReveal";
import "./Landing.css";

/*
 * Example result shown on the landing page.
 * A real response from the planner: Guwahati -> Shillong, 15 Jul 2025.
 */
const EXAMPLE_ROUTES = [
  { id: "Route 1", distance: "97 km", time: "1h 32m", score: 62, recommended: true },
  { id: "Route 2", distance: "185 km", time: "3h 27m", score: 70 },
  { id: "Route 3", distance: "246 km", time: "4h 30m", score: 67 },
];

const FEATURES = [
  { title: "Route planning", text: "Pick two towns and a date and get the road route between them.", path: "M7 19h6c4 0 4-7-1-7s-5-7-1-7h6M5 21a2 2 0 100-4 2 2 0 000 4zM19 7a2 2 0 100-4 2 2 0 000 4z" },
  { title: "Route alternatives", text: "Compare up to three routes on distance, time and risk.", path: "M4 12h7l7-6M11 12l7 6M4 14a2 2 0 100-4 2 2 0 000 4z" },
  { title: "Environmental risk", text: "Rainfall, slope and past landslides along every stretch.", path: "M5 19C5 9 11 4 20 4c0 9-5 15-15 15zm0 0l9-9" },
  { title: "Field reports", text: "Problems reported by officers and approved by an admin.", path: "M6 21V4m0 1h11l-2 4 2 4H6" },
];

const FACTORS = [
  { title: "Rain before the travel date", text: "Rainfall over the last 1, 3 and 7 days, from IMD's daily grid for 2025." },
  { title: "Slope and elevation", text: "How high each road segment sits and how steep it is, from an elevation model." },
  { title: "Landslide history", text: "Past landslides within 5 km and 10 km, from NASA's catalogue." },
];

const STEPS = [
  { title: "You pick a trip and a date", text: "Origin, destination, departure date, plus your vehicle and cargo." },
  { title: "The planner finds up to three routes", text: "The shortest road route first, then alternatives that avoid the roads already used." },
  { title: "Each road segment is looked up for that date", text: "An Isolation Forest model has scored how unusual each day's conditions are." },
  { title: "One route is recommended", text: "Distance and average risk count equally. Check the riskiest stretch too." },
];

const SAMPLE_REPORTS = [
  { title: "Landslide, one lane open", place: "NH 6, near Jowai", status: "Approved", tone: "low" },
  { title: "Road blocked by fallen trees", place: "NH 37, near Nagaon", status: "Awaiting review", tone: "medium" },
  { title: "Debris cleared", place: "SH 5, near Mairang", status: "Resolved", tone: "done" },
];

const DATA_SOURCES = [
  { name: "OpenStreetMap", detail: "Road network: highways, district roads and their connections." },
  { name: "IMD gridded rainfall", detail: "Daily rainfall on a 0.25° grid (about 27 km) for every day of 2025." },
  { name: "Elevation model (DEM)", detail: "Height above sea level, used to work out how steep each road is." },
  { name: "NASA Global Landslide Catalog", detail: "Location and date of past landslides in the region." },
];

const ROUTE_PATH =
  "M723 248C770 282 812 292 858 276S930 318 972 332S1040 346 1075 372S1128 410 1140 440S1160 470 1166 484";

/** The Guwahati to Shillong road drawn over the painted hills. */
function HeroMap() {
  return (
    <>
      <svg className="landing__map" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMax slice">
        <defs>
          <linearGradient id="route-risk" gradientUnits="userSpaceOnUse" x1="723" y1="0" x2="1166" y2="0">
            <stop offset="0" stopColor="#7ed63e" />
            <stop offset="0.45" stopColor="#f5d33b" />
            <stop offset="0.62" stopColor="#f59a2a" />
            <stop offset="0.85" stopColor="#e4472e" />
            <stop offset="1" stopColor="#8fd14f" />
          </linearGradient>
        </defs>
        <g transform="translate(-130 40)">
        <text className="landing__map-state" x="1040" y="212" transform="rotate(-17 1040 212)">ASSAM</text>
        <text className="landing__map-state" x="800" y="396" transform="rotate(15 800 396)">MEGHALAYA</text>
        <path d={ROUTE_PATH} className="landing__road-shadow" />
        <path d={ROUTE_PATH} className="landing__road" pathLength="1" stroke="url(#route-risk)" />
        <g transform="translate(723 248)">
          <circle className="landing__ping" r="9" />
          <path className="landing__pin" d="M0 0L-9-20A10 10 0 119-20Z" />
          <circle cy="-25" r="3.6" fill="#1b2314" />
        </g>
        <g className="landing__town">
          <rect x="735" y="184" width="104" height="34" />
          <text x="787" y="208">Guwahati</text>
          <circle cx="1166" cy="484" r="11" />
          <rect x="1178" y="448" width="96" height="34" />
          <text x="1226" y="472">Shillong</text>
        </g>
        </g>
      </svg>
      <img className="landing__hillside" src={hillside} alt="" />
    </>
  );
}

/** Layers shift slightly against each other as the pointer moves. */
function useDepth(ref) {
  useEffect(() => {
    const hero = ref.current;
    if (!hero || !motionAllowed()) return undefined;

    const move = (event) => {
      if (event.pointerType !== "mouse") return;
      const box = hero.getBoundingClientRect();
      hero.style.setProperty("--px", ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
      hero.style.setProperty("--py", ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
    };
    hero.addEventListener("pointermove", move);
    return () => hero.removeEventListener("pointermove", move);
  }, [ref]);
}

function Landing() {
  const pageRef = useRef(null);
  const heroRef = useRef(null);
  useReveal(pageRef);
  useDepth(heroRef);

  return (
    <div className="landing" ref={pageRef}>
      <section className="landing__hero" ref={heroRef}>
        <Backdrop>
          <HeroMap />
        </Backdrop>

        <div className="landing__hero-copy">
          <h1>
            <span><span>Smarter routes</span></span>
            <span><span>for a more connected</span></span>
            <span><span>North-East India</span></span>
          </h1>
          <p className="landing__lede">
            Pick two towns and a travel date. You get up to three routes, each with its
            distance, travel time and a risk score built from rainfall, slope and past
            landslides.
          </p>
          <div className="landing__actions">
            <Link to="/route-planner" className="btn-gold">Plan a route</Link>
            <a href="#how-it-works" className="btn-line landing__ghost">How risk is scored</a>
          </div>

          <ul className="landing__features">
            {FEATURES.map((feature) => (
              <li key={feature.title}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={feature.path} /></svg>
                <div>
                  <h2>{feature.title}</h2>
                  <p>{feature.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <figure className="landing__example" aria-labelledby="example-caption">
          <p className="landing__example-trip">
            Guwahati <span aria-hidden="true">→</span> Shillong
          </p>
          <p className="landing__example-date">Example result for 15 July 2025</p>
          <table>
            <thead>
              <tr>
                <th scope="col">Route</th>
                <th scope="col">Distance</th>
                <th scope="col">Time</th>
                <th scope="col">Risk</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLE_ROUTES.map((route) => (
                <tr key={route.id} className={route.recommended ? "is-recommended" : ""}>
                  <td>
                    {route.id}
                    {route.recommended ? <small>Recommended</small> : null}
                  </td>
                  <td>{route.distance}</td>
                  <td>{route.time}</td>
                  <td><span className="landing__score">{route.score}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <figcaption id="example-caption">
            Mid-July is peak monsoon, so all three cross high-risk stretches. Route 1 is
            the shortest and has the lowest average risk.
          </figcaption>
        </figure>
      </section>

      <section id="how-it-works" className="landing__section">
        <div className="landing__inner">
          <h2 className="landing__title" data-reveal>
            Every road segment gets a score. <em>Every day.</em>
          </h2>

          <div className="landing__factors" data-reveal>
            {FACTORS.map((factor) => (
              <article key={factor.title}>
                <h3>{factor.title}</h3>
                <p>{factor.text}</p>
              </article>
            ))}
          </div>

          <div className="landing__scale-row">
            <div className="landing__scale" aria-label="Risk score from 0 to 100" role="img">
              <span data-bar className="is-low">Low, under 50</span>
              <span data-bar className="is-medium">Medium, 50+</span>
              <span data-bar className="is-high">High, 80+</span>
            </div>
            <p className="landing__formula">route score = 0.5 × distance + 0.5 × risk</p>
          </div>

          <ol className="landing__steps">
            {STEPS.map((step) => (
              <li key={step.title} data-reveal>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="landing__band" style={{ backgroundImage: `url(${terrain})` }} aria-label="Coverage">
        <dl className="landing__inner landing__facts">
          <div><dt>road segments with a risk score</dt><dd data-count="22600">22,600</dd></div>
          <div><dt>segment-day records</dt><dd>8.25M</dd></div>
          <div><dt>days of 2025 rainfall</dt><dd data-count="365">365</dd></div>
          <div><dt>recorded landslides, 2007–2016</dt><dd data-count="351">351</dd></div>
        </dl>
      </section>

      <section className="landing__section">
        <div className="landing__inner landing__reports">
          <div data-reveal>
            <h2 className="landing__title">
              Officers report. Admins verify. <em>Travellers see it.</em>
            </h2>
            <p>
              Only approved reports appear on planned routes that pass nearby, so a
              rumour never reaches a driver. Field officers sign in with the account an
              administrator created for them.
            </p>
            <Link to="/field-officer/report" className="btn-gold">Report an incident</Link>
          </div>

          <div data-reveal>
            <p className="landing__sample">Sample entries</p>
            <ul>
              {SAMPLE_REPORTS.map((report) => (
                <li key={report.title} className={`is-${report.tone}`}>
                  <div>
                    <strong>{report.title}</strong>
                    <span>{report.place}</span>
                  </div>
                  <em>{report.status}</em>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="landing__section landing__section--sources">
        <div className="landing__inner">
          <h2 className="landing__title" data-reveal>Where the data comes from</h2>
          <ul className="landing__sources">
            {DATA_SOURCES.map((source) => (
              <li key={source.name} data-reveal>
                <h3>{source.name}</h3>
                <p>{source.detail}</p>
              </li>
            ))}
          </ul>
          <p className="landing__note">
            Risk scores help with planning; they don't confirm whether a road is open.
            Dates after 2025 use the same calendar day from 2025, so check local road
            and weather updates before you travel.
          </p>
        </div>
      </section>

      <footer className="landing__footer">
        <div className="landing__inner">
          <div>
            <strong>NER Logistics AI</strong>
            <p>Risk-aware route planning for North-East India.</p>
          </div>
          <p>Map data © OpenStreetMap contributors. Rainfall: IMD. Landslides: NASA.</p>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
