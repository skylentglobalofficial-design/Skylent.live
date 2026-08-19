import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/AuthProvider";
import { usePurchaseProgram } from "@/hooks/useProgramPurchases";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { afterProgramPurchasePath } from "@/lib/learnerFlows";
import { cn } from "@/lib/utils";

type PurchasePlan = {
  planName: string;
  price: number;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  program: {
    slug: string;
    title: string;
    startingPrice?: number | null;
  };
  plan?: PurchasePlan | null;
  onPurchased?: () => void;
};

function errorMessage(error: unknown) {
  const requestError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return (
    requestError.response?.data?.message ||
    requestError.message ||
    "Could not complete the purchase"
  );
}

function canPurchaseAsRole(role?: string | null) {
  const r = String(role || "").toLowerCase();
  return r === "open_student" || r === "student";
}

function formatInr(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function PriceDisplay({ amount }: { amount: number | null | undefined }) {
  if (typeof amount !== "number") {
    return <span className="text-2xl font-bold tracking-tight text-foreground">—</span>;
  }
  if (amount === 0) {
    return (
      <span className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
        Free
      </span>
    );
  }
  return (
    <span className="tabular-nums text-2xl font-bold tracking-tight text-foreground">
      {formatInr(amount)}
    </span>
  );
}

export default function ProgramPurchaseDialog({
  open,
  onOpenChange,
  program,
  plan,
  onPurchased,
}: Props) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const purchase = usePurchaseProgram();
  const amount = plan?.price ?? program.startingPrice;
  const canBuy = canPurchaseAsRole(user?.role);
  const planLabel = plan?.planName || "Standard access";

  const returnPath = `/courses/${program.slug}?purchase=1${
    plan?.planName ? `&plan=${encodeURIComponent(plan.planName)}` : ""
  }`;
  const authQuery = `?redirect=${encodeURIComponent(returnPath)}`;
  const loginPath = `/login${authQuery}`;
  const registerPath = `/register-open${authQuery}`;

  const completePurchase = async () => {
    try {
      const result = await purchase.mutateAsync({
        slug: program.slug,
        planName: plan?.planName,
      });
      toast.success(
        result.upgraded
          ? "Plan upgraded — extra modules are now unlocked"
          : result.alreadyPurchased
            ? "This program is already in My Programs"
            : "Program purchased successfully"
      );
      onOpenChange(false);
      onPurchased?.();
      // Program flow only — do not send users to webinars
      navigate(afterProgramPurchasePath(), { replace: true });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const title = loading
    ? "Checking your session…"
    : !user
      ? "Sign in to continue"
      : !canBuy
        ? "Learner account needed"
        : "Checkout";

  const subtitle = loading
    ? "Verifying your account before checkout"
    : !user
      ? "Sign in with your open learner account to buy this program"
      : !canBuy
        ? "Program purchases are available for open learner accounts"
        : "Review your plan and complete enrollment";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-w-[440px] gap-0 overflow-hidden rounded-3xl border-border/60 p-0 shadow-2xl",
          "sm:max-w-[440px]"
        )}
      >
        {/* Brand header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#1a0a08] via-[#2a1210] to-[#0c0d12] px-6 pb-6 pt-7 text-white">
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#ff6545]/25 blur-3xl"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -bottom-8 left-0 h-28 w-28 rounded-full bg-[#ff8068]/15 blur-2xl"
            aria-hidden
          />
          <div className="relative">
            <div className="mb-4 flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#ff6545]/20 ring-1 ring-[#ff6545]/35">
                <GraduationCap className="h-4 w-4 text-[#ff9a86]" />
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                Skylent · Program
              </span>
            </div>
            <DialogHeader className="space-y-1.5 text-left">
              <DialogTitle className="text-xl font-semibold tracking-tight text-white">
                {title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-white/60">
                {subtitle}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        <div className="space-y-5 px-6 py-5">
          {/* Program summary card — always visible */}
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-b from-muted/50 to-muted/20 shadow-sm">
            <div className="flex items-start gap-3 border-b border-border/60 px-4 py-3.5">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff6545]/10 text-[#ff6545] ring-1 ring-[#ff6545]/15">
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Program
                </p>
                <p className="mt-0.5 truncate text-[15px] font-semibold leading-snug text-foreground">
                  {program.title}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Learning plan
                </p>
                <p className="mt-0.5 text-sm font-medium text-foreground">{planLabel}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Total
                </p>
                <div className="mt-0.5">
                  <PriceDisplay amount={typeof amount === "number" ? amount : null} />
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff6545]/10">
                <Loader2 className="h-6 w-6 animate-spin text-[#ff6545]" />
              </div>
              <p className="text-sm text-muted-foreground">Checking your session…</p>
            </div>
          ) : !user ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#ff6545]/15 bg-[#ff6545]/[0.04] px-4 py-3.5">
                <p className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#ff6545]" />
                  After you sign in and complete purchase, this program unlocks under{" "}
                  <span className="font-medium text-foreground">My Programs</span> in your dashboard.
                </p>
              </div>
              <div className="space-y-2.5">
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full gap-2 rounded-xl bg-[#ff6545] text-[15px] font-semibold text-white shadow-[0_10px_28px_-8px_rgba(255,101,69,0.55)] hover:bg-[#ed5638]"
                >
                  <Link to={loginPath}>
                    Sign in to buy
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 w-full rounded-xl border-border/80 bg-background text-sm font-medium"
                >
                  <Link to={registerPath}>Create open learner account</Link>
                </Button>
              </div>
            </div>
          ) : !canBuy ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3.5 text-sm leading-relaxed text-muted-foreground">
                You are signed in as{" "}
                <span className="font-semibold text-foreground">{String(user.role)}</span>. Use an{" "}
                <span className="font-semibold text-foreground">open learner</span> account to purchase
                and access programs in My Programs.
              </div>
              <div className="space-y-2.5">
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full gap-2 rounded-xl bg-[#ff6545] text-[15px] font-semibold text-white shadow-[0_10px_28px_-8px_rgba(255,101,69,0.55)] hover:bg-[#ed5638]"
                >
                  <Link to={loginPath}>
                    Sign in as open learner
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 w-full rounded-xl border-border/80 text-sm font-medium"
                >
                  <Link to={registerPath}>Create open learner account</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Buyer chip */}
              <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card px-3.5 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff6545]/20 to-[#ff6545]/5 text-[#ff6545] ring-1 ring-[#ff6545]/20">
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Purchasing as
                  </p>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {user.name || user.email}
                  </p>
                  {user.name && user.email ? (
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  ) : null}
                </div>
                <span className="hidden shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-500/20 sm:inline-flex dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" />
                  Learner
                </span>
              </div>

              {/* Benefits */}
              <ul className="space-y-2.5 rounded-2xl border border-border/60 bg-muted/20 px-4 py-3.5">
                {[
                  "Instant access under My Programs",
                  "Curriculum, progress tracking & certificate path",
                  "Secure checkout on Skylent",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>

              <Button
                size="lg"
                className="h-12 w-full gap-2 rounded-xl bg-[#ff6545] text-[15px] font-semibold text-white shadow-[0_12px_32px_-10px_rgba(255,101,69,0.6)] transition hover:bg-[#ed5638] hover:shadow-[0_14px_36px_-10px_rgba(255,101,69,0.7)] disabled:opacity-60"
                onClick={completePurchase}
                disabled={purchase.isPending || typeof amount !== "number"}
              >
                {purchase.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Completing purchase…
                  </>
                ) : amount === 0 ? (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Enroll for free
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" />
                    Pay {formatInr(Number(amount || 0))} &amp; enroll
                    <ArrowRight className="h-4 w-4 opacity-80" />
                  </>
                )}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
                <Lock className="h-3 w-3 shrink-0" />
                Local checkout mode · You&apos;ll land on My Programs after confirmation
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
