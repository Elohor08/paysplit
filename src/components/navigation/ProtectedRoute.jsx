import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getToken } from "../../utils/authStorage";

export default function ProtectedRoute({ role = "user" }) {
  const location = useLocation();
  const authed = Boolean(getToken(role));

  if (!authed) {
    return (
      <Navigate to={role === "admin" ? "/admin/login" : "/login"} replace state={{ from: location }} />
    );
  }
  return <Outlet />;
}
