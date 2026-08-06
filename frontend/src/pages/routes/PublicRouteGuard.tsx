import { useAuth } from "@/hooks/AuthProvider";
import { Navigate, Outlet, useLocation } from "react-router";
import { getHomeRouteForRole } from "@/lib/roles";
import { getAuthToken } from "@/lib/api";
import { isPublicBrowsePath, safeInternalRedirect } from "@/lib/learnerFlows";

export const PublicRouteGuard = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return null;
  }

  if (user && getAuthToken()) {
    // Signed-in learners may still browse marketing: programs, webinars, courses
    if (isPublicBrowsePath(location.pathname)) {
      return <Outlet />;
    }

    // Auth pages: honor ?redirect= (program buy / post-webinar) then role home
    if (
      location.pathname === "/login" ||
      location.pathname === "/register-open" ||
      location.pathname === "/signup" ||
      location.pathname === "/register"
    ) {
      const redirect = safeInternalRedirect(
        new URLSearchParams(location.search).get("redirect")
      );
      if (redirect) {
        return <Navigate to={redirect} replace />;
      }
      const home = getHomeRouteForRole((user as { role?: string })?.role);
      return <Navigate to={home} replace />;
    }

    const home = getHomeRouteForRole((user as { role?: string })?.role);
    return <Navigate to={home} replace />;
  }

  return <Outlet />;
};

export default PublicRouteGuard;
