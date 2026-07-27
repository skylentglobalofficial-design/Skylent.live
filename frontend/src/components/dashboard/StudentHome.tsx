import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  PlayCircle,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { resolveCourseImage } from "@/lib/course-images";

const ONBOARDING_KEY = "edunexus_student_onboarding_dismissed";

export type StudentHomeData = {
  attendanceRate?: number | null;
  pendingAssignments?: number;
  nextExamTitle?: string;
  nextExamDate?: string;
  nextExamId?: string;
  todaySchedule?: Array<{ title: string; time: string }>;
  academicCourses?: CourseCard[];
  certificateCourses?: CourseCard[];
  continueCourse?: CourseCard | null;
  academicCount?: number;
  certificateCount?: number;
  academicProgress?: number;
  certificateProgress?: number;
};

type CourseCard = {
  id: string;
  title: string;
  subjectName?: string;
  subjectCode?: string;
  imageUrl?: string | null;
  progressPct: number;
  mode?: string;
  lastAccessedAt?: string | null;
};

type Props = {
  userName?: string;
  data: StudentHomeData;
};

export function StudentHome({ userName, data }: Props) {
  const navigate = useNavigate();
  const [showTip, setShowTip] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(ONBOARDING_KEY)) setShowTip(true);
    } catch {
      setShowTip(true);
    }
  }, []);

  const dismissTip = () => {
    setShowTip(false);
    try {
      localStorage.setItem(ONBOARDING_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  const pending = data.pendingAssignments ?? 0;
  const academicCount = data.academicCount ?? data.academicCourses?.length ?? 0;
  const certCount = data.certificateCount ?? data.certificateCourses?.length ?? 0;
  const continueCourse = data.continueCourse;

  const todayLine = useMemo(() => {
    const parts: string[] = [];
    if (pending > 0) {
      parts.push(
        `${pending} assignment${pending === 1 ? "" : "s"} pending`
      );
    }
    if (continueCourse && continueCourse.mode === "CERTIFICATE") {
      parts.push(
        `Continue “${continueCourse.subjectName || continueCourse.title}” (${Math.round(continueCourse.progressPct)}%)`
      );
    } else if (data.nextExamTitle && data.nextExamTitle !== "None scheduled") {
      parts.push(`Next exam: ${data.nextExamTitle}`);
    } else if (academicCount > 0) {
      parts.push(`${academicCount} class subject${academicCount === 1 ? "" : "s"} this term`);
    }
    if (parts.length === 0) return "You're all caught up — explore your subjects anytime.";
    return parts.join(" · ");
  }, [pending, continueCourse, data.nextExamTitle, academicCount]);

  const continuePath = continueCourse
    ? continueCourse.mode === "CERTIFICATE"
      ? `/lms/courses/${continueCourse.id}/learn`
      : `/lms/my-subjects`
    : "/lms/my-subjects";

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 md:p-8 min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-background dark:to-background">
      {/* Hero */}
      <section className="rounded-2xl border border-[#ff6545]/20 bg-white dark:bg-card p-4 sm:p-6 md:p-8 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <p className="text-sm font-medium text-[#ff6545] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#ff6545]" /> Your learning hub
            </p>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Hi{userName ? `, ${userName.split(" ")[0]}` : ""} — where do you want to go?
            </h1>
            <p className="text-muted-foreground text-sm md:text-base">{todayLine}</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button
              size="lg"
              onClick={() => navigate(continuePath)}
              className="gap-2"
            >
              <PlayCircle className="h-4 w-4" />
              {continueCourse?.mode === "CERTIFICATE"
                ? "Continue course"
                : "Open class subjects"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate("/lms/certificate-courses")}
            >
              Certificate courses
            </Button>
          </div>
        </div>

        {showTip && (
          <div className="mt-6 relative rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 pr-10 text-sm">
            <button
              type="button"
              onClick={dismissTip}
              className="absolute right-2 top-2 rounded-md p-1 text-muted-foreground hover:bg-background/80"
              aria-label="Dismiss tip"
            >
              <X className="h-4 w-4" />
            </button>
            <p className="font-medium text-foreground">New here? Two places to learn:</p>
            <ol className="mt-2 list-decimal list-inside space-y-1 text-muted-foreground">
              <li>
                <strong className="text-foreground">Class subjects</strong> — semester notes,
                assignments, and exams for your batch.
              </li>
              <li>
                <strong className="text-foreground">Certificate courses</strong> — self-paced
                video playlists; finish 100% to download a certificate.
              </li>
            </ol>
          </div>
        )}
      </section>

      {/* Two journey cards */}
      <section className="grid gap-4 md:grid-cols-2">
        <JourneyCard
          icon={BookOpen}
          badge="Class course"
          title="My class subjects"
          description="Semester work for your batch — materials, assignments, and exams."
          countLabel={
            academicCount === 0
              ? "No subjects enrolled yet"
              : `${academicCount} subject${academicCount === 1 ? "" : "s"} this term`
          }
          progress={data.academicProgress}
          emptyHint="Ask your admin to enroll you in course offerings."
          cta="Go to My Subjects"
          onCta={() => navigate("/lms/my-subjects")}
          courses={(data.academicCourses || []).slice(0, 3)}
        />
        <JourneyCard
          icon={Award}
          badge="Self-paced"
          title="Certificate courses"
          description="Video playlists you complete at your own pace. Earn a downloadable certificate at 100%."
          countLabel={
            certCount === 0
              ? "No certificate courses yet"
              : `${certCount} course${certCount === 1 ? "" : "s"} · earn certificates`
          }
          progress={data.certificateProgress}
          emptyHint="When your college publishes a certificate course, it will show up here."
          cta="Browse certificate courses"
          onCta={() => navigate("/lms/certificate-courses")}
          courses={(data.certificateCourses || []).slice(0, 3)}
          onCourseClick={(id) => navigate(`/lms/courses/${id}/learn`)}
        />
      </section>

      {/* Up next + schedule */}
      <section className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-lg">Up next</CardTitle>
            <CardDescription>What needs your attention right now</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <UpNextRow
              icon={ClipboardList}
              title={
                pending > 0
                  ? `${pending} pending assignment${pending === 1 ? "" : "s"}`
                  : "No pending assignments"
              }
              subtitle={
                pending > 0
                  ? "Submit work before the due date"
                  : "You're clear on assignments"
              }
              actionLabel={pending > 0 ? "Open" : "View"}
              onAction={() => navigate("/lms/assignments")}
              highlight={pending > 0}
            />
            <UpNextRow
              icon={FileText}
              title={
                data.nextExamTitle && data.nextExamTitle !== "None scheduled"
                  ? data.nextExamTitle
                  : "No exam this week"
              }
              subtitle={
                data.nextExamDate && data.nextExamTitle !== "None scheduled"
                  ? data.nextExamDate
                  : "Nothing scheduled right now"
              }
              actionLabel="Exams"
              onAction={() => navigate("/lms/exams")}
              highlight={Boolean(
                data.nextExamTitle && data.nextExamTitle !== "None scheduled"
              )}
            />
            <UpNextRow
              icon={CheckCircle2}
              title={
                data.attendanceRate != null
                  ? `Attendance ${data.attendanceRate}%`
                  : "Attendance not recorded yet"
              }
              subtitle={
                data.attendanceRate != null
                  ? "Your present / late / excused rate"
                  : "Appears after faculty marks your first class"
              }
              actionLabel="Details"
              onAction={() => navigate("/attendance")}
            />
            {pending === 0 &&
              (!data.nextExamTitle || data.nextExamTitle === "None scheduled") && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400 pt-1 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  You&apos;re all caught up on deadlines.
                </p>
              )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Today&apos;s classes</CardTitle>
            <CardDescription>From your published timetable</CardDescription>
          </CardHeader>
          <CardContent>
            {(data.todaySchedule || []).length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No classes on the timetable for today.
                <Button
                  variant="link"
                  className="mt-1 h-auto p-0"
                  onClick={() => navigate("/timetable")}
                >
                  View full timetable
                </Button>
              </div>
            ) : (
              <ul className="space-y-2">
                {data.todaySchedule?.map((period, i) => (
                  <li
                    key={`${period.title}-${i}`}
                    className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                  >
                    <span className="font-medium truncate pr-2">{period.title}</span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {period.time}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function JourneyCard({
  icon: Icon,
  badge,
  title,
  description,
  countLabel,
  progress,
  emptyHint,
  cta,
  onCta,
  courses,
  onCourseClick,
}: {
  icon: typeof BookOpen;
  badge: string;
  title: string;
  description: string;
  countLabel: string;
  progress?: number;
  emptyHint: string;
  cta: string;
  onCta: () => void;
  courses: CourseCard[];
  onCourseClick?: (id: string) => void;
}) {
  return (
    <Card className="flex flex-col border border-border/80 shadow-sm">
      <CardHeader className="space-y-4 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
            <Icon className="h-5 w-5 text-foreground/70" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              {badge}
            </p>
            <CardTitle className="text-lg leading-tight mt-0.5">{title}</CardTitle>
          </div>
        </div>
        <CardDescription className="text-sm leading-relaxed">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="mt-auto space-y-4 pt-0">
        <div>
          <p className="text-sm font-medium text-foreground/90">{countLabel}</p>
          {typeof progress === "number" && courses.length > 0 && (
            <div className="mt-2 space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Average progress</span>
                <span className="tabular-nums">{Math.round(progress)}%</span>
              </div>
              <Progress value={Math.min(100, progress)} className="h-1.5" />
            </div>
          )}
          {courses.length === 0 && (
            <p className="mt-2 text-xs text-muted-foreground">{emptyHint}</p>
          )}
        </div>

        {courses.length > 0 && (
          <ul className="space-y-1.5">
            {courses.map((c) => {
              const thumb = resolveCourseImage({
                imageUrl: c.imageUrl,
                title: c.title,
                subjectName: c.subjectName,
                subjectCode: c.subjectCode,
              });
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2.5 rounded-md border border-border/70 bg-background px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/50"
                    onClick={() =>
                      onCourseClick ? onCourseClick(c.id) : onCta()
                    }
                  >
                    <span className="h-9 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                      <img
                        src={thumb}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    </span>
                    <span className="truncate font-medium pr-2 flex-1">
                      {c.subjectName || c.title}
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground shrink-0">
                      {Math.round(c.progressPct)}%
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <Button className="w-full gap-2" onClick={onCta} variant="outline">
          {cta}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}

function UpNextRow({
  icon: Icon,
  title,
  subtitle,
  actionLabel,
  onAction,
  highlight,
}: {
  icon: typeof ClipboardList;
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-3",
        highlight && "border-primary/30 bg-primary/5"
      )}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{title}</p>
        <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
      </div>
      <Button size="sm" variant={highlight ? "default" : "ghost"} onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}


