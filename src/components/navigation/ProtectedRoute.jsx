import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getToken, getUser } from "../../utils/authStorage";
import { registerUser } from "../../utils/localRegistry";

export default function ProtectedRoute({ role = "user" }) {
  const location = useLocation();
  const authed = Boolean(getToken(role));

  // Users who were already signed in before the registry existed get added here.
  useEffect(() => {
    if (authed && role === "user") registerUser(getUser("user"));
  }, [authed, role]);

  if (!authed) {
    return (
      <Navigate to={role === "admin" ? "/admin/login" : "/login"} replace state={{ from: location }} />
    );
  }
  return <Outlet />;
}
