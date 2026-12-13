import terrain from "../assets/terrain.jpg";
import "./Backdrop.css";

/** The painted hills with drifting fog and monsoon rain. Purely decorative. */
function Backdrop({ children, shade = "left" }) {
  return (
    <div className={`backdrop backdrop--${shade}`} aria-hidden="true">
      <div className="backdrop__zoom">
        <img className="backdrop__art" src={terrain} alt="" />
        {children}
      </div>
      <div className="backdrop__fog" />
      <div className="backdrop__fog backdrop__fog--low" />
      <div className="backdrop__shade" />
      <div className="backdrop__rain backdrop__rain--far" />
      <div className="backdrop__rain backdrop__rain--near" />
    </div>
  );
}

export default Backdrop;
