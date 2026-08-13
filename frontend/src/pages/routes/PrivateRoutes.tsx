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
  const { loading, user } = useAuth();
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

  // Org pages load their own academic years. Do not trap college admins on
  // /settings/academic-years when AuthContext.year is still null (profile
  // refresh failed, or years exist but the session year has not loaded).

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
