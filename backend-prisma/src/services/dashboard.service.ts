import { DayOfWeek, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

const dayMap: DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
];

function dayOfWeek(date = new Date()) {
  return dayMap[date.getDay()];
}

export async function getStudentDashboard(input: {
  organizationId: string;
  studentId: string;
}) {
  const today = dayOfWeek();

  const [user, enrollments, todayPeriods, recentResults] = await Promise.all([
    prisma.user.findFirst({
      where: { id: input.studentId, organizationId: input.organizationId },
      select: {
        id: true,
        name: true,
        email: true,
        enrollmentNo: true,
        batch: { select: { id: true, name: true } },
        admissionRecord: true,
        studentProfile: true,
      },
    }),
    prisma.courseEnrollment.findMany({
      where: { organizationId: input.organizationId, studentId: input.studentId },
      include: {
        courseOffering: {
          select: {
            id: true,
            title: true,
            component: true,
            credit: true,
            subject: { select: { code: true, name: true } },
            teachingAssignments: {
              include: { faculty: { select: { id: true, name: true } } },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.timetablePeriod.findMany({
      where: {
        day: today,
        timetable: {
          status: "PUBLISHED",
          organizationId: input.organizationId,
          batch: {
            students: { some: { id: input.studentId } },
          },
        },
      },
      orderBy: { startTime: "asc" },
      include: {
        courseOffering: { select: { id: true, title: true } },
        teacher: { select: { id: true, name: true } },
        room: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.resultDeclaration.findMany({
      where: {
        organizationId: input.organizationId,
        status: "PUBLISHED",
        marks: { some: { studentId: input.studentId } },
      },
      orderBy: { publishedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        publishedAt: true,
        courseOffering: { select: { id: true, title: true } },
      },
    }),
  ]);

  return {
    user,
    stats: {
      registeredCourses: enrollments.length,
      averageProgress:
        enrollments.length > 0
          ? Math.round(
              (enrollments.reduce((total, enrollment) => total + enrollment.progressPct, 0) /
                enrollments.length) *
                100
            ) / 100
          : 0,
    },
    registeredCourses: enrollments,
    todayPeriods,
    recentResults,
  };
}

export async function getFacultyDashboard(input: {
  organizationId: string;
  facultyId: string;
}) {
  const today = dayOfWeek();

  const [assignments, todayPeriods, pendingSubmissions] = await Promise.all([
    prisma.teachingAssignment.findMany({
      where: { organizationId: input.organizationId, facultyId: input.facultyId },
      include: {
        courseOffering: {
          include: {
            subject: { select: { code: true, name: true } },
            batch: { select: { id: true, name: true } },
            _count: { select: { enrollments: true, contentSections: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.timetablePeriod.findMany({
      where: {
        day: today,
        teacherId: input.facultyId,
        timetable: { organizationId: input.organizationId, status: "PUBLISHED" },
      },
      orderBy: { startTime: "asc" },
      include: {
        courseOffering: { select: { id: true, title: true } },
        room: { select: { id: true, name: true, code: true } },
      },
    }),
    prisma.assignmentSubmission.count({
      where: {
        assignment: {
          organizationId: input.organizationId,
          courseOffering: {
            teachingAssignments: { some: { facultyId: input.facultyId } },
          },
        },
        gradedAt: null,
      },
    }),
  ]);

  return {
    stats: {
      assignedCourses: assignments.length,
      todayClasses: todayPeriods.length,
      pendingSubmissions,
    },
    assignments,
    todayPeriods,
  };
}

export async function getOrgAdminDashboard(organizationId: string) {
  const [
    students,
    faculty,
    programs,
    batches,
    courseOfferings,
    activeTimetables,
    publishedResults,
  ] = await Promise.all([
    prisma.user.count({ where: { organizationId, role: UserRole.STUDENT } }),
    prisma.user.count({ where: { organizationId, role: UserRole.FACULTY } }),
    prisma.program.count({ where: { organizationId } }),
    prisma.batch.count({ where: { organizationId } }),
    prisma.courseOffering.count({ where: { organizationId } }),
    prisma.timetable.count({ where: { organizationId, status: "PUBLISHED" } }),
    prisma.resultDeclaration.count({ where: { organizationId, status: "PUBLISHED" } }),
  ]);

  return {
    students,
    faculty,
    programs,
    batches,
    courseOfferings,
    activeTimetables,
    publishedResults,
  };
}
