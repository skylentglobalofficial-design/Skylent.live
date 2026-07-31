import { useEffect } from "react";
import { useAuth } from "@/hooks/AuthProvider";
import { getAuthToken } from "@/lib/api";
import { Navigate, Outlet, useLocation } from "react-router";
import { Loader2 } from "lucide-react"; // Optional: for loading spinner
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebar/AppSidebar";
import { DashboardHeader } from "@/components/sidebar/DashboardHeader";

const PrivateRoutes = () => {
  const { loading, user, year } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!user || !getAuthToken()) return;

    // Push dummy state to trap browser back button within protected dashboard
    window.history.pushState(null, "", window.location.href);

    const handlePopState = () => {
      if (getAuthToken()) {
        // Intercept back button and remain inside protected dashboard environment
        window.history.pushState(null, "", window.location.href);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [user, location.pathname]);

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Independent certification learners are not tied to college academic years
  // Accept both API enum and UI role strings (payment session may set either briefly)
  const role = String(user.role || "").toLowerCase();
  const isOpenStudent = role === "open_student";
  const isSuperAdmin = role === "super_admin";
  const isAdmin = role === "admin" || role === "org_admin";

  // Open learners / platform super admins never require an org academic year
  if (!year && !isOpenStudent && !isSuperAdmin) {
    // Scenario A: Admin needs to create a year
    if (isAdmin) {
      // CRITICAL: Only redirect if they are NOT ALREADY on the settings page.
      // If we don't check this, it causes an infinite loop (Blank Page).
      if (location.pathname !== "/settings/academic-years") {
        return <Navigate to="/settings/academic-years" replace />;
      }
      // If they ARE on the settings page, we let code flow down to render the Sidebar/Outlet
    }
    // Scenario B: Non-admins cannot use the system without an active year
    else {
      return <Navigate to="/login" replace />;
    }
  }
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 overflow-x-hidden">
        <DashboardHeader />
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default PrivateRoutes;
