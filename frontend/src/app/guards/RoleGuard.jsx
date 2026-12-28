import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../core/auth/AuthContext";

export function RoleGuard({ allowedRoles = [] }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user?.role) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/forbidden" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
