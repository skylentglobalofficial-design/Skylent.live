import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";
import { useNavigate } from "react-router";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Award,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  PlayCircle,
  TrendingUp,
  Users,
  Video,
  Wallet,
} from "lucide-react";

import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import {
  StudentHome,
  type StudentHomeData,
} from "@/components/dashboard/StudentHome";
// Import SuperAdminHome
import { SuperAdminHome, type SuperAdminDashboardData } from "@/components/dashboard/SuperAdminHome";
import { personalGreeting } from "@/lib/greeting";
import { cn } from "@/lib/utils";

type DashboardViewData = {
  totalStudents?: number;
  totalTeachers?: number;
  activeTimetables?: number;
  publishedResults?: number;
  recentActivity?: string[];
  myClassesCount?: number;
  pendingGrading?: number;
  nextClass?: string;
  nextClassTime?: string;
  todayClasses?: number;
  attendanceRate?: number | null;
  pendingAssignments?: number;
  nextExamTitle?: string;
  nextExamDate?: string;
  nextExamId?: string;
  averageProgress?: number;
  registeredCourses?: number;
  linkedChildren?: number;
  totalPendingAssignments?: number;
  averageAttendanceRate?: number | null;
  upcomingExams?: number;
  children?: Array<{
    id: string;
    name: string;
    batchName?: string;
    attendanceRate?: number | null;
    pendingAssignments?: number;
    nextExamTitle?: string;
  }>;
  todaySchedule?: Array<{
    title: string;
    time: string;
  }>;
  studentHome?: StudentHomeData;
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [statsData, setStatsData] = useState<DashboardViewData>({});

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        const { data } = await api.get(dashboardPath(user.role));
        setStatsData(normalizeDashboardStats(user.role, data));
      } catch (error) {
        console.error("Failed to load dashboard", error);
        setStatsData({});
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-7">
          <Skeleton className="col-span-4 h-100" />
          <Skeleton className="col-span-3 h-100" />
        </div>
      </div>
    );
  }

  const role = user?.role || "student";
  const isSuperAdmin = role === "SUPER_ADMIN" || role === "super_admin";
  const isAdmin = role === "admin" || role === "ORG_ADMIN";
  const isParent = role === "parent" || role === "PARENT";
  const isFaculty = role === "teacher" || role === "FACULTY";

  if (isSuperAdmin) {
    return <SuperAdminHome data={statsData as unknown as SuperAdminDashboardData} />;
  }

  // Self-serve certificate learner dashboard (no "open learner" wording in UI)
  if (role === "open_student" || role === "OPEN_STUDENT") {
    const continueId =
      (statsData as any).continueCourseId ||
      (statsData as any).continueCourse?.courseOffering?.id ||
      (statsData as any).continueCourse?.courseOfferingId;

    const quickLinks = [
      {
        label: "My Programs",
        to: "/lms/programs",
        icon: BookOpen,
        primary: true,
      },
      { label: "My Certificates", to: "/lms/my-certificates", icon: Award },
      { label: "Webinars", to: "/lms/webinars", icon: Video },
      { label: "Skylent Wallet", to: "/account/wallet", icon: Wallet },
      {
        label: "Continue Learning",
        to: continueId
          ? `/lms/courses/${continueId}/learn`
          : "/lms/certificate-courses",
        icon: PlayCircle,
        arrow: true,
      },
    ];

    const quotes = [
      "The best investment you can make is in yourself.",
      "Small steps every day lead to big results.",
      "Learn something new today — future you will thank you.",
    ];
    const quote = quotes[new Date().getDate() % quotes.length];

    return (
      <div className="min-h-screen flex-1 space-y-7 bg-background p-4 pt-5 sm:p-6 sm:pt-6 md:p-8">
        <div className="relative overflow-hidden rounded-3xl border border-[#ff6545]/20 bg-card px-5 py-6 shadow-sm sm:px-8 sm:py-8">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#ff6545]/70 to-transparent" />
          <p className="relative mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ff8068]">
            <TrendingUp className="size-3.5" />
            Learning overview
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {personalGreeting(user?.name)}{" "}
            <span className="inline-block" aria-hidden>
              👋
            </span>
          </h2>
          <p className="mt-2 text-sm italic text-muted-foreground sm:text-base">
            &ldquo;{quote}&rdquo;
          </p>
          <div className="mt-5 flex items-center gap-3 sm:hidden">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[#ff6545] transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, Number(statsData.averageProgress) || 0))}%`,
                }}
              />
            </div>
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              {statsData.averageProgress ?? 0}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Courses enrolled",
              value: String(statsData.registeredCourses ?? 0),
              detail: "Active learning paths",
              icon: BookOpen,
              color: "text-sky-400",
              background: "bg-sky-400/10",
            },
            {
              label: "Progress",
              value: `${statsData.averageProgress ?? 0}%`,
              detail: "Average completion",
              icon: TrendingUp,
              color: "text-emerald-400",
              background: "bg-emerald-400/10",
            },
            {
              label: "Completed",
              value: String((statsData as any).completedCourses ?? 0),
              detail: "Courses finished",
              icon: CheckCircle2,
              color: "text-violet-400",
              background: "bg-violet-400/10",
            },
            {
              label: "Certificates",
              value: String((statsData as any).certificatesEarned ?? 0),
              detail: "Credentials earned",
              icon: Award,
              color: "text-[#ff8068]",
              background: "bg-[#ff6545]/10",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="group min-h-[132px] rounded-2xl border border-border/80 bg-card px-4 py-4 shadow-sm transition-colors hover:border-[#ff6545]/25 sm:px-5 sm:py-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground sm:text-xs">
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
              </div>
            );
          })}
        </div>

        <section className="space-y-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Quick access
            </p>
            <p className="mt-1 text-sm text-foreground/80">
              Pick up where you left off.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Button
                  key={link.label}
                  variant={link.primary ? "default" : "outline"}
                  className={cn(
                    "h-12 justify-between rounded-xl border-border/80 bg-card/70 px-3.5 font-medium text-foreground shadow-sm transition-all hover:border-[#ff6545]/35 hover:bg-card",
                    link.primary &&
                      "border-transparent bg-[#ff6545] text-white shadow-[0_8px_24px_rgba(255,101,69,0.18)] hover:bg-[#ed5638] hover:text-white"
                  )}
                  onClick={() => navigate(link.to)}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{link.label}</span>
                  </span>
                  {link.arrow && <ArrowRight className="size-4 shrink-0" />}
                </Button>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Dedicated student home — clearer journeys for new users
  if (role === "student" || role === "STUDENT") {
    return (
      <StudentHome
        userName={user?.name}
        data={statsData.studentHome || {
          attendanceRate: statsData.attendanceRate,
          pendingAssignments: statsData.pendingAssignments,
          nextExamTitle: statsData.nextExamTitle,
          nextExamDate: statsData.nextExamDate,
          todaySchedule: statsData.todaySchedule,
        }}
      />
    );
  }

  return (
    <div className="flex-1 space-y-6 p-4 sm:p-6 md:p-8 pt-4 sm:pt-6 bg-background min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0 p-4 sm:p-6 bg-card rounded-2xl border border-[#ff6545]/25 shadow-sm">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h2>
          <p className="text-[#ff8068] font-medium mt-1">
            Welcome back, {user?.name}!{" "}
            {isParent
              ? "Here is an overview of your linked students."
              : "Here is your daily academic overview."}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {isAdmin && (
            <Button className="bg-[#ff6545] hover:bg-[#ed5638] text-white" onClick={() => navigate("/users/students")}>Manage Students</Button>
          )}
          {isFaculty && (
            <Button className="bg-[#ff6545] hover:bg-[#ed5638] text-white" onClick={() => navigate("/lms/exams")}>Create Quiz</Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <DashboardStats role={role} data={statsData} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {isAdmin && (
          <div className="col-span-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Institute snapshot</CardTitle>
                <CardDescription>Current academic configuration counts.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {(statsData.recentActivity || []).map((activity, i) => (
                    <div
                      key={i}
                      className="flex items-start border-b pb-4 last:mb-0 last:border-0 last:pb-0"
                    >
                      <CheckCircle2 className="mr-2 mt-1 h-4 w-4 text-[#ff8068]" />
                      <p className="text-sm font-medium leading-none">{activity}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {isParent && (
          <div className="col-span-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Linked students</CardTitle>
                <CardDescription>
                  Attendance, pending work, and next exams for each child.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {(statsData.children || []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No students are linked to this parent account yet. Ask an admin to link
                    children.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {statsData.children?.map((child) => (
                      <div
                        key={child.id}
                        className="rounded-xl border border-border bg-muted/40 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-foreground">{child.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {child.batchName || "No batch assigned"}
                            </p>
                          </div>
                          <Users className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <p className="text-muted-foreground">Attendance</p>
                            <p className="font-semibold text-foreground">
                              {child.attendanceRate != null
                                ? `${child.attendanceRate}%`
                                : "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Pending</p>
                            <p className="font-semibold text-foreground">
                              {child.pendingAssignments ?? 0}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Next exam</p>
                            <p className="font-semibold text-foreground truncate">
                              {child.nextExamTitle || "None"}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {isFaculty &&
          (statsData.todaySchedule || []).length > 0 && (
            <div className="col-span-4 space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Today&apos;s schedule</CardTitle>
                  <CardDescription>Published timetable periods for today.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {statsData.todaySchedule?.map((period, index) => (
                    <div
                      key={`${period.title}-${index}`}
                      className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                    >
                      <p className="text-sm font-medium">{period.title}</p>
                      <p className="text-xs text-muted-foreground">{period.time}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

        <div
          className={
            isAdmin || isParent || (statsData.todaySchedule || []).length > 0
              ? "col-span-3 space-y-4"
              : "col-span-7 lg:col-span-3 space-y-4"
          }
        >
          <Card>
            <CardHeader>
              <CardTitle>Quick Links</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2">
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => navigate("/timetable")}
              >
                <Calendar className="mr-2 h-4 w-4" /> View Timetable
              </Button>
              <Button
                variant="outline"
                className="justify-start"
                onClick={() => navigate("/attendance")}
              >
                <FileText className="mr-2 h-4 w-4" /> Attendance
              </Button>
              {!isParent && (
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => navigate("/lms/materials")}
                >
                  <FileText className="mr-2 h-4 w-4" /> Study Materials
                </Button>
              )}
              {isAdmin && (
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() => navigate("/settings/academic-years")}
                >
                  <Calendar className="mr-2 h-4 w-4" /> Academic Settings
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function dashboardPath(role?: string) {
  if (role === "SUPER_ADMIN" || role === "super_admin") return "/dashboard/superadmin";
  if (role === "ORG_ADMIN" || role === "admin") return "/dashboard/admin";
  if (role === "FACULTY" || role === "teacher") return "/dashboard/faculty";
  if (role === "PARENT" || role === "parent") return "/dashboard/parent";
  if (role === "OPEN_STUDENT" || role === "open_student") return "/dashboard/open-student";
  return "/dashboard/student";
}

function formatDate(value?: string | Date | null) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function normalizeDashboardStats(role: string | undefined, data: any): DashboardViewData {
  if (role === "super_admin" || role === "SUPER_ADMIN") {
    return data;
  }

  if (role === "admin" || role === "ORG_ADMIN") {
    return {
      totalStudents: data.students ?? 0,
      totalTeachers: data.faculty ?? 0,
      activeTimetables: data.activeTimetables ?? 0,
      publishedResults: data.publishedResults ?? 0,
      recentActivity: [
        `${data.programs || 0} programs configured`,
        `${data.batches || 0} batches configured`,
        `${data.courseOfferings || 0} course offerings active`,
      ],
    };
  }

  if (role === "teacher") {
    const nextPeriod = data.todayPeriods?.[0];
    return {
      myClassesCount: data.stats?.assignedCourses || 0,
      pendingGrading: data.stats?.pendingSubmissions || 0,
      todayClasses: data.stats?.todayClasses ?? data.todayPeriods?.length ?? 0,
      nextClass: nextPeriod?.courseOffering?.title || "No classes today",
      nextClassTime: nextPeriod
        ? `${nextPeriod.startTime} – ${nextPeriod.endTime}`
        : "No periods scheduled",
      todaySchedule: (data.todayPeriods || []).map((period: any) => ({
        title: period.courseOffering?.title || "Class",
        time: `${period.startTime} – ${period.endTime}`,
      })),
    };
  }

  if (role === "parent") {
    return {
      linkedChildren: data.stats?.linkedChildren ?? 0,
      totalPendingAssignments: data.stats?.totalPendingAssignments ?? 0,
      averageAttendanceRate: data.stats?.averageAttendanceRate ?? null,
      upcomingExams: data.stats?.upcomingExams ?? 0,
      children: (data.children || []).map((child: any) => ({
        id: child.id,
        name: child.name,
        batchName: child.batch?.name,
        attendanceRate: child.stats?.attendanceRate ?? null,
        pendingAssignments: child.stats?.pendingAssignments ?? 0,
        nextExamTitle: child.nextExam?.title,
      })),
    };
  }

  if (role === "open_student") {
    const continueCourse = data.continueCourse;
    return {
      registeredCourses:
        (data.stats?.certificateCourses ?? 0) +
        (data.stats?.purchasedPrograms ?? 0),
      averageProgress: data.stats?.averageProgress ?? 0,
      completedCourses: data.stats?.completedCourses ?? 0,
      certificatesEarned: data.stats?.certificatesEarned ?? 0,
      continueCourseId:
        continueCourse?.courseOffering?.id ||
        continueCourse?.courseOfferingId ||
        undefined,
      continueCourse,
    } as DashboardViewData;
  }

  // Student — map real fields only + structured home data
  const nextExam = data.nextExam;
  const mapEnrollment = (enrollment: any) => ({
    id: enrollment.courseOffering?.id || enrollment.courseOfferingId || "",
    title: enrollment.courseOffering?.title || "Course",
    subjectName: enrollment.courseOffering?.subject?.name,
    subjectCode: enrollment.courseOffering?.subject?.code,
    imageUrl: enrollment.courseOffering?.imageUrl ?? null,
    progressPct: enrollment.progressPct ?? 0,
    mode: enrollment.courseOffering?.mode || "ACADEMIC",
    lastAccessedAt: enrollment.lastAccessedAt ?? null,
  });

  const academicCourses = (data.academicCourses || data.registeredCourses || [])
    .filter(
      (e: any) =>
        !e.courseOffering?.mode || e.courseOffering?.mode === "ACADEMIC"
    )
    .map(mapEnrollment)
    .filter((c: { id: string }) => c.id);

  const certificateCourses = (data.certificateCourses || data.registeredCourses || [])
    .filter((e: any) => e.courseOffering?.mode === "CERTIFICATE")
    .map(mapEnrollment)
    .filter((c: { id: string }) => c.id);

  const continueRaw = data.continueCourse;
  const continueCourse = continueRaw
    ? mapEnrollment(continueRaw)
    : certificateCourses.find((c: { progressPct: number }) => c.progressPct < 100) ||
      academicCourses[0] ||
      null;

  return {
    attendanceRate: data.stats?.attendanceRate ?? null,
    pendingAssignments: data.stats?.pendingAssignments ?? 0,
    averageProgress: data.stats?.averageProgress ?? 0,
    registeredCourses: data.stats?.registeredCourses ?? 0,
    nextExamTitle: nextExam?.title || "None scheduled",
    nextExamDate: nextExam?.dueDate
      ? `Due ${formatDate(nextExam.dueDate)}`
      : "No upcoming published exams",
    nextExamId: nextExam?.id,
    todaySchedule: (data.todayPeriods || []).map((period: any) => ({
      title: period.courseOffering?.title || "Class",
      time: `${period.startTime} – ${period.endTime}`,
    })),
    studentHome: {
      attendanceRate: data.stats?.attendanceRate ?? null,
      pendingAssignments: data.stats?.pendingAssignments ?? 0,
      nextExamTitle: nextExam?.title || "None scheduled",
      nextExamDate: nextExam?.dueDate
        ? `Due ${formatDate(nextExam.dueDate)}`
        : undefined,
      nextExamId: nextExam?.id,
      todaySchedule: (data.todayPeriods || []).map((period: any) => ({
        title: period.courseOffering?.title || "Class",
        time: `${period.startTime} – ${period.endTime}`,
      })),
      academicCourses,
      certificateCourses,
      continueCourse,
      academicCount: data.stats?.academicCourses ?? academicCourses.length,
      certificateCount: data.stats?.certificateCourses ?? certificateCourses.length,
      academicProgress: data.stats?.academicProgress ?? 0,
      certificateProgress: data.stats?.certificateProgress ?? 0,
    },
  };
}
