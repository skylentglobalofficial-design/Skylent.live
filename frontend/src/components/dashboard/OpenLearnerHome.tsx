import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  ShoppingBag,
  Video,
  Wallet,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";
import { useMyProgramEnrollments } from "@/hooks/useProgramPurchases";
import { isPaidWebinarStatus, LEARNER_ROUTES } from "@/lib/learnerFlows";
import { personalGreeting } from "@/lib/greeting";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type WebinarReg = {
  id: string;
  status: string;
  accessUnlocked?: boolean;
  webinar?: {
    id: string;
    slug: string;
    title: string;
    startsAt: string;
    priceInr?: number;
  };
};

export function OpenLearnerHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    data: enrollments = [],
    isLoading: programsLoading,
  } = useMyProgramEnrollments();

  const paidPrograms = enrollments.filter((e) => e.status === "PAID");

  const { data: webinarRegs = [], isLoading: webinarsLoading } = useQuery({
    queryKey: ["my-webinars-paid", user?.id || user?._id],
    queryFn: async () => {
      const { data } = await api.get("/webinars/me");
      const rows = (Array.isArray(data) ? data : []) as WebinarReg[];
      return rows.filter(
        (r) => r.accessUnlocked === true || isPaidWebinarStatus(r.status)
      );
    },
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const loading = programsLoading || webinarsLoading;

  return (
    <div className="min-h-screen flex-1 space-y-7 bg-background p-4 pt-5 sm:p-6 sm:pt-6 md:p-8">
      <div className="relative overflow-hidden rounded-3xl border border-[#ff6545]/20 bg-card px-5 py-6 shadow-sm sm:px-8 sm:py-8">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#ff6545]/70 to-transparent" />
        <p className="relative mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff8068]">
          Your library
        </p>
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {personalGreeting(user?.name)}{" "}
          <span aria-hidden>👋</span>
        </h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
          You only see what you have paid for. Webinar seats and programs unlock separately —
          paying for one never unlocks the other.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Paid webinars",
            value: loading ? "—" : String(webinarRegs.length),
            detail: "Unlocked sessions",
            icon: Video,
            color: "text-[#ff8068]",
            background: "bg-[#ff6545]/10",
            to: LEARNER_ROUTES.webinars,
          },
          {
            label: "Paid programs",
            value: loading ? "—" : String(paidPrograms.length),
            detail: "Unlocked courses",
            icon: BookOpen,
            color: "text-sky-400",
            background: "bg-sky-400/10",
            to: LEARNER_ROUTES.programs,
          },
          {
            label: "Wallet",
            value: "→",
            detail: "Credits & ledger",
            icon: Wallet,
            color: "text-emerald-400",
            background: "bg-emerald-400/10",
            to: "/account/wallet",
          },
          {
            label: "Purchases",
            value: "→",
            detail: "Payment history",
            icon: ShoppingBag,
            color: "text-violet-400",
            background: "bg-violet-400/10",
            to: "/account/purchases",
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => navigate(stat.to)}
              className="group min-h-[120px] rounded-2xl border border-border/80 bg-card px-4 py-4 text-left shadow-sm transition hover:border-[#ff6545]/30 sm:px-5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  {stat.label}
                </p>
                <span className={cn("grid size-8 place-items-center rounded-lg", stat.background)}>
                  <Icon className={cn("size-4", stat.color)} />
                </span>
              </div>
              <p className="mt-4 text-3xl font-bold tabular-nums tracking-tight text-foreground">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.detail}</p>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Video className="h-5 w-5 text-[#ff6545]" />
              Your webinars
            </CardTitle>
            <CardDescription>Only sessions you paid for (e.g. ₹99 seat).</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 rounded-xl" />
                <Skeleton className="h-14 rounded-xl" />
              </div>
            ) : webinarRegs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                <Lock className="mx-auto h-8 w-8 text-muted-foreground/40" />
                <p className="mt-3 text-sm font-medium">No paid webinars yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Register on the public Webinars page and complete payment to unlock.
                </p>
                <Button asChild size="sm" className="mt-4 bg-[#ff6545] text-white hover:bg-[#ed5638]">
                  <Link to="/webinars">Browse webinars</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-2">
                {webinarRegs.slice(0, 5).map((reg) => (
                  <li key={reg.id}>
                    <Link
                      to={LEARNER_ROUTES.webinars}
                      className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/20 px-3 py-3 transition hover:border-[#ff6545]/30"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {reg.webinar?.title || "Webinar"}
                        </p>
                        <p className="text-xs capitalize text-muted-foreground">
                          {String(reg.status).toLowerCase().replace(/_/g, " ")}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {webinarRegs.length > 0 && (
              <Button asChild variant="outline" className="mt-4 w-full rounded-xl">
                <Link to={LEARNER_ROUTES.webinars}>Open webinar library</Link>
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-5 w-5 text-[#ff6545]" />
              Your programs
            </CardTitle>
            <CardDescription>Only programs you purchased. Webinar pay does not unlock these.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 rounded-xl" />
                <Skeleton className="h-14 rounded-xl" />
              </div>
            ) : paidPrograms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                <Lock className="mx-auto h-8 w-8 text-muted-foreground/40" />
                <p className="mt-3 text-sm font-medium">No programs unlocked</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Buy a program from the catalog to unlock modules inside the dashboard.
                </p>
                <Button asChild size="sm" className="mt-4 bg-[#ff6545] text-white hover:bg-[#ed5638]">
                  <Link to="/programs">Browse programs</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-2">
                {paidPrograms.slice(0, 5).map((enrollment) => (
                  <li key={enrollment.id}>
                    <Link
                      to={`/lms/programs/${enrollment.program.slug}`}
                      className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/20 px-3 py-3 transition hover:border-[#ff6545]/30"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {enrollment.program.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {enrollment.planName || "Standard access"}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {paidPrograms.length > 0 && (
              <Button asChild variant="outline" className="mt-4 w-full rounded-xl">
                <Link to={LEARNER_ROUTES.programs}>Open program library</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
