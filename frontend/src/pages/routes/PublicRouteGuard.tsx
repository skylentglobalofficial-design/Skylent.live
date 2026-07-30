import { useAuth } from "@/hooks/AuthProvider";
import { Navigate, Outlet } from "react-router";
import { getHomeRouteForRole } from "@/lib/roles";
import { getAuthToken } from "@/lib/api";

export const PublicRouteGuard = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (user && getAuthToken()) {
    const home = getHomeRouteForRole((user as { role?: string })?.role);
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
};

export default PublicRouteGuard;
