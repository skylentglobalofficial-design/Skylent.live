import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Award, BookOpen, CheckCircle2, Clock, Layers3, ShoppingBag } from "lucide-react";
import { useCourses, type DBCourse } from "@/hooks/useCourses";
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

function defaultPlan(course: DBCourse) {
  const plan =
    course.pricing_plans.find((item) => item.is_popular) ??
    [...course.pricing_plans].sort((a, b) => a.price - b.price)[0];
  return plan ? { planName: plan.plan_name, price: plan.price } : null;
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
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-[#2a1412] via-[#171017] to-[#08090d] p-5 text-white">
        {course.thumbnail_url && (
          <>
            <img src={course.thumbnail_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />
          </>
        )}
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <Badge className="border-white/15 bg-black/35 text-white hover:bg-black/35">
              {course.category === "professional" ? "Professional" : "Certification"}
            </Badge>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/10">
              <BookOpen className="h-5 w-5" />
            </span>
          </div>
          <h3 className="line-clamp-2 text-lg font-semibold leading-tight">{course.title}</h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
          {course.short_desc || "Explore the published curriculum and learning plan."}
        </p>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#ff6545]" />
            {course.duration || "Self-paced"}
          </span>
          <span className="flex items-center gap-1.5">
            <Layers3 className="h-3.5 w-3.5 text-[#ff6545]" />
            {course.modules.length} modules
          </span>
        </div>

        {enrollment && (
          <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs">
            <p className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Purchased
            </p>
            <p className="mt-1 text-muted-foreground">
              {enrollment.planName || "Standard access"}
              {enrollment.purchasedAt
                ? ` · ${new Date(enrollment.purchasedAt).toLocaleDateString("en-IN")}`
                : ""}
            </p>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <p className="font-semibold">
            {enrollment
              ? enrollment.amountInr === 0
                ? "Free"
                : `₹${enrollment.amountInr.toLocaleString("en-IN")}`
              : getCoursePriceLabel(course)}
          </p>
          {enrollment ? (
            <Button asChild size="sm" variant="outline">
              <Link to={`/courses/${course.slug}`}>View program</Link>
            </Button>
          ) : (
            <Button size="sm" onClick={() => onBuy?.(course)} className="bg-[#ff6545] text-white hover:bg-[#ed5638]">
              Buy program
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
    () => new Map(enrollments.map((enrollment) => [enrollment.programId, enrollment])),
    [enrollments]
  );
  const purchased = enrollments.map((enrollment) => ({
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
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#ff6545]">Learning library</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">My Programs</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Access programs you have purchased and discover other programs available from Skylent.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="h-5 w-5 text-[#ff6545]" /> Purchased Programs
          </CardTitle>
          <CardDescription>Your active program purchases and selected learning plans.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingGrid />
          ) : purchased.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center">
              <BookOpen className="mx-auto h-9 w-9 text-muted-foreground/50" />
              <p className="mt-3 text-sm font-medium">No programs purchased yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Choose one from the available programs below.</p>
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
            <ShoppingBag className="h-5 w-5 text-[#ff6545]" /> Explore More Programs
          </CardTitle>
          <CardDescription>Review curricula and purchase another learning program.</CardDescription>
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
        />
      )}
    </div>
  );
}
