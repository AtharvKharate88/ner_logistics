import { Link } from "react-router-dom";
import Backdrop from "../components/Backdrop";
import "./NotFound.css";

function NotFound() {
  return (
    <section className="not-found">
      <Backdrop shade="full" />
      <p className="not-found__code">Page not found</p>
      <h1>This page doesn't exist</h1>
      <p className="not-found__text">
        The link may be old or mistyped. Try planning a route or go back to the
        home page.
      </p>
      <div className="not-found__actions">
        <Link to="/route-planner" className="not-found__button not-found__button--primary">
          Plan a route
        </Link>
        <Link to="/" className="not-found__button">
          Home
        </Link>
      </div>
    </section>
  );
}

export default NotFound;
