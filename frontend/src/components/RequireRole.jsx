import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { homeFor } from "../utils/auth";

function RequireRole({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return user.role === role ? children : <Navigate to={homeFor(user.role)} replace />;
}

export default RequireRole;
