import { Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { getRoleDisplayName } from "@/lib/roles";
import { cn } from "@/lib/utils";

/**
 * Sticky top bar for authenticated layout.
 * Mobile: icon-only menu control opens the nav drawer.
 */
export function DashboardHeader() {
  const { user } = useAuth();
  const { isMobile, openMobile, setOpenMobile } = useSidebar();

  const roleLabel = getRoleDisplayName(user?.role);
  const displayName =
    user?.role === "super_admin" || user?.role === "SUPER_ADMIN"
      ? "Skylent Platform"
      : user?.name?.trim() || "Account";

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-12 shrink-0 items-center gap-3 border-b border-border/70 bg-background/95 px-3 backdrop-blur-md supports-[backdrop-filter]:bg-background/85",
        "sm:h-14 sm:gap-3 sm:px-4"
      )}
    >
      {isMobile ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            "size-10 shrink-0 rounded-xl",
            "border border-[#ff6545]/30 bg-[#ff6545]/10 text-[#ff8068]",
            "hover:bg-[#ff6545]/15 hover:text-[#ff8068]",
            "active:scale-95"
          )}
          onClick={() => setOpenMobile(!openMobile)}
          aria-label={openMobile ? "Close navigation" : "Open navigation"}
          aria-expanded={openMobile}
        >
          {openMobile ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      ) : (
        <SidebarTrigger className="size-9 shrink-0 rounded-lg" />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-[15px] font-semibold leading-none tracking-tight text-foreground sm:text-base">
            {displayName}
          </p>
          {isMobile && (
            <span className="shrink-0 rounded-full border border-border/80 bg-muted/40 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {roleLabel}
            </span>
          )}
        </div>
        {!isMobile && (
          <p className="mt-1 truncate text-xs text-muted-foreground">{roleLabel}</p>
        )}
      </div>
    </header>
  );
}
