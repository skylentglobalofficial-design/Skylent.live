import { Menu } from "lucide-react";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { getRoleDisplayName } from "@/lib/roles";
import { cn } from "@/lib/utils";

/**
 * Sticky top bar for authenticated layout.
 * Mobile: "Menu" opens the full nav drawer (Platform Admin tabs, etc.).
 * Selecting a tab navigates and closes the drawer (see NavMain).
 */
export function DashboardHeader() {
  const { user } = useAuth();
  const { isMobile, openMobile, setOpenMobile } = useSidebar();

  const roleLabel = getRoleDisplayName(user?.role);
  const name = user?.name?.split(" ")[0] || "Account";

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border/80 bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-4"
      )}
    >
      {isMobile ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10 gap-2 rounded-xl border-[#ff6545]/35 bg-[#ff6545]/10 px-3 font-semibold text-[#ff8068] hover:bg-[#ff6545]/15 hover:text-[#ff8068]"
          onClick={() => setOpenMobile(!openMobile)}
          aria-label={openMobile ? "Close menu" : "Open menu"}
          aria-expanded={openMobile}
        >
          <Menu className="h-5 w-5" />
          <span>Menu</span>
        </Button>
      ) : (
        <SidebarTrigger className="size-9 rounded-lg" />
      )}

      <Separator orientation="vertical" className="mx-1 hidden h-6 sm:block" />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground sm:text-base">
          {name}
        </p>
        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
          {roleLabel}
        </p>
      </div>
    </header>
  );
}
