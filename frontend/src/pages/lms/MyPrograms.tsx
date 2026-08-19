import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Award,
  CheckCircle2,
  Clock,
  Layers3,
  Lock,
  ShoppingBag,
  Unlock,
} from "lucide-react";
import { countLearningModules, useCourses, type DBCourse } from "@/hooks/useCourses";
import {
  useMyProgramEnrollments,
  type ProgramEnrollment,
} from "@/hooks/useProgramPurchases";
import { getPublicCourses, getCoursePriceLabel } from "@/lib/publicCourses";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import ProgramPurchaseDialog from "@/components/program/ProgramPurchaseDialog";
import { cn } from "@/lib/utils";

function defaultPlan(course: DBCourse) {
  const plan =
    course.pricing_plans.find((item) => item.is_popular) ??
    [...course.pricing_plans].sort((a, b) => a.price - b.price)[0];
  return plan ? { planName: plan.plan_name, price: plan.price } : null;
}

function isProgramUnlocked(enrollment?: ProgramEnrollment) {
  return enrollment?.status === "PAID";
}

function ProgramCard({
  course,
  enrollment,
  onBuy,
}: {
  course: DBCourse;
  enrollment?: ProgramEnrollment;
  onBuy?: (course: DBCourse) => void;
}) {
  const unlocked = isProgramUnlocked(enrollment);
  const priceLabel = unlocked
    ? enrollment!.amountInr === 0
      ? "Free"
      : `₹${enrollment!.amountInr.toLocaleString("en-IN")}`
    : getCoursePriceLabel(course);

  return (
    <article
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
        unlocked
          ? "border-emerald-500/30 dark:border-emerald-500/25"
          : "border-border"
      )}
    >
      {/* Always force light text on dark hero — fixes light-mode link color inheritance */}
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#3a1a14] via-[#1c1218] to-[#0f1117] p-5 text-white">
        {course.thumbnail_url ? (
          <>
            <img
              src={course.thumbnail_url}
              alt=""
              className={cn(
                "absolute inset-0 h-full w-full object-cover",
                !unlocked && "scale-105 blur-[2px] opacity-70"
              )}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/20" />
          </>
        ) : (
          /* Soft brand glow when no thumbnail so light mode still reads clearly */
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,101,69,0.28),transparent_55%)]"
            aria-hidden
          />
        )}
        <div className="relative z-[1] flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <Badge className="border-white/20 bg-white/15 text-white shadow-sm hover:bg-white/20">
              {course.category === "professional" ? "Professional" : "Certification"}
            </Badge>
            {unlocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-50 ring-1 ring-emerald-300/40 backdrop-blur-sm">
                <Unlock className="h-3 w-3" />
                Unlocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/90 ring-1 ring-white/25 backdrop-blur-sm">
                <Lock className="h-3 w-3" />
                Locked
              </span>
            )}
          </div>
          <h3 className="line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-white drop-shadow-sm">
            {unlocked ? (
              <Link
                to={`/lms/programs/${course.slug}`}
                className="text-white no-underline transition hover:text-white hover:underline hover:decoration-white/70"
              >
                {course.title}
              </Link>
            ) : (
              <span className="text-white">{course.title}</span>
            )}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col bg-card p-5">
        <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
          {course.short_desc || "Explore the published curriculum and learning plan."}
        </p>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#ff6545]" />
            {course.duration || "Self-paced"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Layers3 className="h-3.5 w-3.5 shrink-0 text-[#ff6545]" />
            {countLearningModules(course.modules)} modules
          </span>
        </div>

        {unlocked ? (
          <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-50 px-3 py-2.5 text-xs dark:border-emerald-500/20 dark:bg-emerald-500/10">
            <p className="flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Purchased · full access
            </p>
            <p className="mt-1 text-emerald-800/70 dark:text-emerald-100/60">
              {enrollment!.planName || "Standard access"}
              {enrollment!.purchasedAt
                ? ` · ${new Date(enrollment!.purchasedAt).toLocaleDateString("en-IN")}`
                : ""}
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-border bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[#ff6545]" />
              Pay to unlock modules &amp; lessons
            </p>
            <p className="mt-1 leading-relaxed">
              Webinar registration alone does not unlock programs. Purchase this program to learn
              inside your dashboard.
            </p>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/70 pt-4">
          <p className="text-base font-semibold tabular-nums text-foreground">{priceLabel}</p>
          {unlocked ? (
            <Button
              asChild
              size="sm"
              className="rounded-lg bg-[#ff6545] text-white shadow-sm hover:bg-[#ed5638] hover:text-white"
            >
              <Link to={`/lms/programs/${course.slug}`}>Continue learning</Link>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => onBuy?.(course)}
              className="gap-1.5 rounded-lg bg-[#ff6545] text-white shadow-sm hover:bg-[#ed5638] hover:text-white"
            >
              <Lock className="h-3.5 w-3.5" />
              Buy to unlock
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

function LoadingGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((item) => (
        <Skeleton key={item} className="h-80 rounded-xl" />
      ))}
    </div>
  );
}

export default function MyPrograms() {
  const { data: courses, isLoading: coursesLoading } = useCourses();
  const { data: enrollments = [], isLoading: enrollmentsLoading } = useMyProgramEnrollments();
  const [selectedCourse, setSelectedCourse] = useState<DBCourse | null>(null);
  const [purchaseOpen, setPurchaseOpen] = useState(false);

  const publicCourses = useMemo(() => getPublicCourses(courses), [courses]);
  const enrollmentByProgram = useMemo(
    () =>
      new Map(
        enrollments
          .filter((enrollment) => enrollment.status === "PAID")
          .map((enrollment) => [enrollment.programId, enrollment])
      ),
    [enrollments]
  );
  const purchased = enrollments
    .filter((enrollment) => enrollment.status === "PAID")
    .map((enrollment) => ({
      course: enrollment.program,
      enrollment,
    }));
  const available = publicCourses.filter((course) => !enrollmentByProgram.has(course.id));
  const loading = coursesLoading || enrollmentsLoading;

  const buy = (course: DBCourse) => {
    setSelectedCourse(course);
    setPurchaseOpen(true);
  };

  return (
    <div className="space-y-8 p-4 sm:p-6 md:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#ff6545]">
          Learning library
        </p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">My Programs</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Programs unlock only after you purchase them. Paying for a webinar does not unlock program
          content.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="h-5 w-5 text-[#ff6545]" /> Purchased programs
          </CardTitle>
          <CardDescription>
            Paid programs with full dashboard access to modules, lessons, and videos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingGrid />
          ) : purchased.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center">
              <Lock className="mx-auto h-9 w-9 text-muted-foreground/50" />
              <p className="mt-3 text-sm font-medium">No programs unlocked yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Buy a program below to unlock learning inside your dashboard.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {purchased.map(({ course, enrollment }) => (
                <ProgramCard key={enrollment.id} course={course} enrollment={enrollment} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShoppingBag className="h-5 w-5 text-[#ff6545]" /> Locked programs
          </CardTitle>
          <CardDescription>
            Browse catalog programs. Content stays locked until payment is complete.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingGrid />
          ) : available.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
              You already own every published program.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {available.map((course) => (
                <ProgramCard key={course.id} course={course} onBuy={buy} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedCourse && (
        <ProgramPurchaseDialog
          open={purchaseOpen}
          onOpenChange={setPurchaseOpen}
          program={{
            slug: selectedCourse.slug,
            title: selectedCourse.title,
            startingPrice: selectedCourse.starting_price,
          }}
          plan={defaultPlan(selectedCourse)}
          onPurchased={() => {
            setPurchaseOpen(false);
            setSelectedCourse(null);
          }}
        />
      )}
    </div>
  );
}
