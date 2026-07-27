import type { ComponentType } from "react";
import {
  Users,
  BookOpen,
  Clock,
  GraduationCap,
  CalendarDays,
  AlertCircle,
  LineChart,
  UserRound,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatsProps {
  role: string;
  data: Record<string, unknown>;
}

export function DashboardStats({ role, data }: StatsProps) {
  if (role === "admin") {
    return (
      <>
        <StatCard
          title="Total Students"
          icon={Users}
          value={String(data.totalStudents ?? 0)}
          hint="Enrolled in this institute"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Total Teachers"
          icon={GraduationCap}
          value={String(data.totalTeachers ?? 0)}
          hint="Active faculty"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Active Timetables"
          icon={Clock}
          value={String(data.activeTimetables ?? 0)}
          hint="Published schedules"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Published Results"
          icon={BookOpen}
          value={String(data.publishedResults ?? 0)}
          hint="Result declarations"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
      </>
    );
  }

  if (role === "teacher") {
    return (
      <>
        <StatCard
          title="My Courses"
          icon={Users}
          value={String(data.myClassesCount ?? 0)}
          hint="Teaching assignments"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Pending Grading"
          icon={AlertCircle}
          value={String(data.pendingGrading ?? 0)}
          hint="Ungraded submissions"
          iconClassName="text-orange-500"
        />
        <StatCard
          title="Next Class"
          icon={Clock}
          value={String(data.nextClass ?? "No classes")}
          hint={String(data.nextClassTime ?? "No periods scheduled today")}
          compact
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Today's Classes"
          icon={CalendarDays}
          value={String(data.todayClasses ?? 0)}
          hint="Periods on today's timetable"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
      </>
    );
  }

  if (role === "parent") {
    return (
      <>
        <StatCard
          title="Linked Children"
          icon={UserRound}
          value={String(data.linkedChildren ?? 0)}
          hint="Students linked to your account"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Pending Assignments"
          icon={BookOpen}
          value={String(data.totalPendingAssignments ?? 0)}
          hint="Across all linked students"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Avg Attendance"
          icon={LineChart}
          value={
            data.averageAttendanceRate != null
              ? `${data.averageAttendanceRate}%`
              : "—"
          }
          hint="Average across children"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
        <StatCard
          title="Upcoming Exams"
          icon={CalendarDays}
          value={String(data.upcomingExams ?? 0)}
          hint="Children with a next exam"
          iconClassName="text-blue-500 dark:text-blue-400"
        />
      </>
    );
  }

  // Student ONLY
  return (
    <>
      <StatCard
        title="Attendance"
        icon={Clock}
        value={
          data.attendanceRate != null ? `${data.attendanceRate}%` : "No data"
        }
        hint="Present / late / excused rate"
        iconClassName="text-[#ff6545]"
      />
      <StatCard
        title="Pending Assignments"
        icon={BookOpen}
        value={String(data.pendingAssignments ?? 0)}
        hint="Published work not yet submitted"
        iconClassName="text-[#ff6545]"
      />
      <StatCard
        title="Next Exam"
        icon={CalendarDays}
        value={String(data.nextExamTitle ?? "None scheduled")}
        hint={String(data.nextExamDate ?? "No upcoming published exams")}
        compact
        iconClassName="text-[#ff6545]"
      />
      <StatCard
        title="Course Progress"
        icon={LineChart}
        value={`${data.averageProgress ?? 0}%`}
        hint={`${data.registeredCourses ?? 0} enrolled course(s)`}
        iconClassName="text-[#ff6545]"
      />
    </>
  );
}

function StatCard({
  title,
  icon: Icon,
  value,
  hint,
  compact,
  iconClassName = "text-muted-foreground",
}: {
  title: string;
  icon: ComponentType<{ className?: string }>;
  value: string;
  hint: string;
  compact?: boolean;
  iconClassName?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${iconClassName}`} />
      </CardHeader>
      <CardContent>
        <div className={compact ? "text-xl font-bold truncate" : "text-2xl font-bold"}>
          {value}
        </div>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  );
}
