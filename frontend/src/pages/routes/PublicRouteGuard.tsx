import { useAuth } from "@/hooks/AuthProvider";
import { Navigate, Outlet, useLocation } from "react-router";
import { getHomeRouteForRole } from "@/lib/roles";
import { getAuthToken } from "@/lib/api";

export const PublicRouteGuard = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return null;
  }

  if (user && getAuthToken()) {
    const canBrowseWhileSignedIn =
      location.pathname === "/programs" ||
      location.pathname.startsWith("/courses/");
    if (canBrowseWhileSignedIn) return <Outlet />;

    const redirect = new URLSearchParams(location.search).get("redirect");
    if (redirect?.startsWith("/") && !redirect.startsWith("//")) {
      return <Navigate to={redirect} replace />;
    }
    const home = getHomeRouteForRole((user as { role?: string })?.role);
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
};

export default PublicRouteGuard;
