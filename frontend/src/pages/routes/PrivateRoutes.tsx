import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/AuthProvider";
import { Navigate, Outlet, useLocation } from "react-router";
import { Loader2 } from "lucide-react";
import {
  SidebarInset,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/sidebar/AppSidebar";
import { DashboardHeader } from "@/components/sidebar/DashboardHeader";

const PROGRAM_EDITOR_PATH = /^\/platform\/programs\/[^/]+\/edit\/?$/;

function ProgramEditorSidebarState() {
  const location = useLocation();
  const { open, setOpen, openMobile, setOpenMobile } = useSidebar();
  const restoreOpen = useRef<boolean | null>(null);
  const restoreMobile = useRef<boolean | null>(null);
  const inProgramEditor = PROGRAM_EDITOR_PATH.test(location.pathname);

  useEffect(() => {
    if (inProgramEditor) {
      if (restoreOpen.current === null) {
        restoreOpen.current = open;
        restoreMobile.current = openMobile;
        if (open) setOpen(false);
        if (openMobile) setOpenMobile(false);
      }
      return;
    }

    if (restoreOpen.current !== null) {
      const previousOpen = restoreOpen.current;
      const previousMobile = restoreMobile.current ?? false;
      restoreOpen.current = null;
      restoreMobile.current = null;
      setOpen(previousOpen);
      setOpenMobile(previousMobile);
    }
  }, [inProgramEditor, open, openMobile, setOpen, setOpenMobile]);

  return null;
}

const PrivateRoutes = () => {
  const { loading, user, year } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    const redirect = `${location.pathname}${location.search || ""}`;
    const loginTo =
      redirect && redirect !== "/"
        ? `/login?redirect=${encodeURIComponent(redirect)}`
        : "/login";
    return <Navigate to={loginTo} replace />;
  }

  // Independent certification learners / platform super admins are not tied to org years.
  // Accept both API enum and UI role strings (payment session may set either briefly).
  const role = String(user.role || "").toLowerCase();
  const isOpenStudent = role === "open_student";
  const isSuperAdmin = role === "super_admin";
  const isAdmin = role === "admin" || role === "org_admin";

  // Only org admins must set up an academic year. Teachers, students, and parents
  // stay on the dashboard even when GET /academic-years fails (403 / empty) —
  // redirecting them to /login while the session is still valid caused a
  // login ↔ dashboard bounce and History API spam.
  if (!year && isAdmin && !isOpenStudent && !isSuperAdmin) {
    if (location.pathname !== "/settings/academic-years") {
      return <Navigate to="/settings/academic-years" replace />;
    }
  }

  return (
    <SidebarProvider>
      <ProgramEditorSidebarState />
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
