import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Menu, Wallet, X } from "lucide-react";
import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { getRoleDisplayName } from "@/lib/roles";
import { formatPersonName } from "@/lib/greeting";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/sidebar/NotificationBell";

/**
 * Sticky top bar for authenticated layout.
 * Mobile: icon-only menu control opens the nav drawer.
 * Open learners: wallet credits on the right.
 */
export function DashboardHeader() {
  const { user } = useAuth();
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const [walletCredits, setWalletCredits] = useState<number | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);

  const role = String(user?.role || "").toLowerCase();
  const isOpenStudent = role === "open_student";

  const roleLabel = getRoleDisplayName(user?.role);
  const displayName =
    user?.role === "super_admin" || user?.role === "SUPER_ADMIN"
      ? "Skylent Platform"
      : formatPersonName(user?.name) || "Account";

  useEffect(() => {
    if (!isOpenStudent || !user) {
      setWalletCredits(null);
      return;
    }

    let cancelled = false;
    setWalletLoading(true);

    (async () => {
      try {
        const { data } = await api.get("/wallet/me");
        // Total wallet credits (locked + unlocked)
        const total =
          typeof data?.balanceCredits === "number" ? data.balanceCredits : 0;
        if (!cancelled) setWalletCredits(total);
      } catch {
        if (!cancelled) setWalletCredits(0);
      } finally {
        if (!cancelled) setWalletLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpenStudent, user?._id]);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-12 shrink-0 items-center gap-3 border-b border-border bg-background/95 px-3 backdrop-blur-md supports-[backdrop-filter]:bg-background/90",
        "sm:h-14 sm:gap-3 sm:px-4"
      )}
    >
      {isMobile && (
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

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <NotificationBell />
        {isOpenStudent && (
          <Link
            to="/account/wallet"
            className={cn(
              "flex min-h-10 min-w-[84px] shrink-0 items-center gap-2 rounded-2xl border border-[#ff6545]/35 bg-card/70 px-2.5 py-1.5 whitespace-nowrap shadow-sm transition-all",
              "hover:border-[#ff6545]/65 hover:bg-[#ff6545]/10 hover:shadow-[0_0_18px_rgba(255,101,69,0.12)]",
              "active:scale-[0.98] sm:min-h-11 sm:min-w-[112px] sm:gap-2.5 sm:px-3.5 sm:py-2"
            )}
            aria-label="Open Skylent Wallet"
            title="Open Skylent Wallet"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#ff6545]/12 text-[#ff8068] sm:size-8">
              <Wallet className="size-3.5 sm:size-4" />
            </span>
            <div className="leading-none">
              <p className="hidden text-[10px] font-semibold uppercase tracking-[0.08em] text-[#ff8068]/80 sm:block">
                Wallet
              </p>
              <p className="text-sm font-bold tabular-nums text-foreground sm:mt-0.5">
                {walletLoading || walletCredits == null
                  ? "…"
                  : `₹${walletCredits.toLocaleString("en-IN")}`}
              </p>
            </div>
          </Link>
        )}
      </div>
    </header>
  );
}
