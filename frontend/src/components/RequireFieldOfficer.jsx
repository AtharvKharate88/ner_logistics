import { Navigate } from "react-router-dom";
import { isFieldOfficer } from "../utils/auth";

// Reads login state on every visit, so it is never stale after login or logout.
function RequireFieldOfficer({ children }) {
  return isFieldOfficer() ? children : <Navigate to="/field-officer/login" replace />;
}

export default RequireFieldOfficer;
