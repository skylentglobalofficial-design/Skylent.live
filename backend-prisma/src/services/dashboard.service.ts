import {
  AssignmentStatus,
  AttendanceStatus,
  DayOfWeek,
  ExamStatus,
  PublicProgramEnrollmentStatus,
  UserRole,
  PaymentStatus,
} from "@prisma/client";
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

function roundPct(value: number) {
  return Math.round(value * 10) / 10;
}

async function getStudentAttendanceRate(studentId: string) {
  const records = await prisma.attendanceRecord.groupBy({
    by: ["status"],
    where: { studentId },
    _count: { _all: true },
  });

  const total = records.reduce((sum, row) => sum + row._count._all, 0);
  if (total === 0) return null;

  const presentLike = records
    .filter(
      (row) =>
        row.status === AttendanceStatus.PRESENT ||
        row.status === AttendanceStatus.LATE ||
        row.status === AttendanceStatus.EXCUSED
    )
    .reduce((sum, row) => sum + row._count._all, 0);

  return roundPct((presentLike / total) * 100);
}

async function getStudentPendingAssignmentCount(input: {
  organizationId: string;
  studentId: string;
}) {
  return prisma.assignment.count({
    where: {
      organizationId: input.organizationId,
      status: AssignmentStatus.PUBLISHED,
      courseOffering: {
        enrollments: { some: { studentId: input.studentId } },
      },
      submissions: { none: { studentId: input.studentId } },
    },
  });
}

async function getStudentNextExam(input: {
  organizationId: string;
  studentId: string;
}) {
  const now = new Date();
  return prisma.exam.findFirst({
    where: {
      organizationId: input.organizationId,
      status: ExamStatus.PUBLISHED,
      dueDate: { gte: now },
      OR: [
        { batch: { students: { some: { id: input.studentId } } } },
        {
          courseOffering: {
            enrollments: { some: { studentId: input.studentId } },
          },
        },
      ],
    },
    orderBy: { dueDate: "asc" },
    select: {
      id: true,
      title: true,
      dueDate: true,
      duration: true,
      courseOffering: { select: { id: true, title: true } },
    },
  });
}

export async function getStudentDashboard(input: {
  organizationId: string;
  studentId: string;
}) {
  const today = dayOfWeek();

  const [
    user,
    enrollments,
    todayPeriods,
    recentResults,
    pendingAssignments,
    attendanceRate,
    nextExam,
  ] = await Promise.all([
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
            mode: true,
            isCertificateEnabled: true,
            imageUrl: true,
            subject: { select: { code: true, name: true } },
            teachingAssignments: {
              include: { faculty: { select: { id: true, name: true } } },
            },
            _count: { select: { contentSections: true } },
          },
        },
      },
      orderBy: [{ lastAccessedAt: "desc" }, { updatedAt: "desc" }],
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
    getStudentPendingAssignmentCount(input),
    getStudentAttendanceRate(input.studentId),
    getStudentNextExam(input),
  ]);

  const averageProgress =
    enrollments.length > 0
      ? Math.round(
          (enrollments.reduce((total, enrollment) => total + enrollment.progressPct, 0) /
            enrollments.length) *
            100
        ) / 100
      : 0;

  const academicEnrollments = enrollments.filter(
    (e) => e.courseOffering.mode === "ACADEMIC"
  );
  const certificateEnrollments = enrollments.filter(
    (e) => e.courseOffering.mode === "CERTIFICATE"
  );

  const avgFor = (list: typeof enrollments) =>
    list.length === 0
      ? 0
      : Math.round(
          (list.reduce((t, e) => t + e.progressPct, 0) / list.length) * 100
        ) / 100;

  const continueCourse =
    enrollments.find((e) => (e.lastAccessedAt || e.progressPct > 0) && e.progressPct < 100) ||
    certificateEnrollments.find((e) => e.progressPct < 100) ||
    academicEnrollments[0] ||
    enrollments[0] ||
    null;

  return {
    user,
    stats: {
      registeredCourses: enrollments.length,
      academicCourses: academicEnrollments.length,
      certificateCourses: certificateEnrollments.length,
      averageProgress,
      academicProgress: avgFor(academicEnrollments),
      certificateProgress: avgFor(certificateEnrollments),
      pendingAssignments,
      attendanceRate,
      todayClasses: todayPeriods.length,
    },
    registeredCourses: enrollments,
    academicCourses: academicEnrollments,
    certificateCourses: certificateEnrollments,
    continueCourse,
    todayPeriods,
    recentResults,
    nextExam,
  };
}

/** Dashboard for independent certification learners (no college / org). */
export async function getOpenStudentDashboard(input: { studentId: string }) {
  const user = await prisma.user.findFirst({
    where: { id: input.studentId, role: UserRole.OPEN_STUDENT },
    select: { id: true, name: true, email: true },
  });

  const enrollments = await prisma.courseEnrollment.findMany({
    where: {
      studentId: input.studentId,
      courseOffering: { mode: "CERTIFICATE" },
    },
    include: {
      courseOffering: {
        select: {
          id: true,
          title: true,
          component: true,
          credit: true,
          mode: true,
          isCertificateEnabled: true,
          imageUrl: true,
          subject: { select: { code: true, name: true } },
          teachingAssignments: {
            include: { faculty: { select: { id: true, name: true } } },
          },
          _count: { select: { contentSections: true } },
        },
      },
    },
    orderBy: [{ lastAccessedAt: "desc" }, { updatedAt: "desc" }],
  });

  const certificates = await prisma.courseCertificate.count({
    where: { studentId: input.studentId },
  });

  const purchasedPrograms = await prisma.publicProgramEnrollment.count({
    where: {
      userId: input.studentId,
      status: PublicProgramEnrollmentStatus.PAID,
    },
  });

  const averageProgress =
    enrollments.length > 0
      ? Math.round(
          (enrollments.reduce((total, e) => total + e.progressPct, 0) / enrollments.length) *
            100
        ) / 100
      : 0;

  const continueCourse =
    enrollments.find((e) => e.progressPct < 100) || enrollments[0] || null;

  const completedCourses = enrollments.filter((e) => e.progressPct >= 100).length;

  return {
    user,
    stats: {
      certificateCourses: enrollments.length,
      purchasedPrograms,
      completedCourses,
      averageProgress,
      certificatesEarned: certificates,
    },
    certificateCourses: enrollments,
    continueCourse,
  };
}

export async function getParentDashboard(input: {
  organizationId: string;
  parentId: string;
}) {
  const links = await prisma.parentStudent.findMany({
    where: {
      parentId: input.parentId,
      student: { organizationId: input.organizationId },
    },
    orderBy: { createdAt: "desc" },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          enrollmentNo: true,
          batch: {
            select: {
              id: true,
              name: true,
              program: { select: { id: true, name: true, code: true } },
            },
          },
        },
      },
    },
  });

  const children = await Promise.all(
    links.map(async (link) => {
      const studentId = link.student.id;
      const [attendanceRate, pendingAssignments, nextExam, recentResults] =
        await Promise.all([
          getStudentAttendanceRate(studentId),
          getStudentPendingAssignmentCount({
            organizationId: input.organizationId,
            studentId,
          }),
          getStudentNextExam({
            organizationId: input.organizationId,
            studentId,
          }),
          prisma.resultDeclaration.count({
            where: {
              organizationId: input.organizationId,
              status: "PUBLISHED",
              marks: { some: { studentId } },
            },
          }),
        ]);

      return {
        id: studentId,
        name: link.student.name,
        email: link.student.email,
        enrollmentNo: link.student.enrollmentNo,
        batch: link.student.batch,
        stats: {
          attendanceRate,
          pendingAssignments,
          publishedResults: recentResults,
        },
        nextExam,
      };
    })
  );

  const totalPendingAssignments = children.reduce(
    (sum, child) => sum + child.stats.pendingAssignments,
    0
  );
  const attendanceValues = children
    .map((child) => child.stats.attendanceRate)
    .filter((value): value is number => value !== null);
  const averageAttendanceRate =
    attendanceValues.length > 0
      ? roundPct(
          attendanceValues.reduce((sum, value) => sum + value, 0) / attendanceValues.length
        )
      : null;
  const upcomingExams = children.filter((child) => child.nextExam).length;

  return {
    stats: {
      linkedChildren: children.length,
      totalPendingAssignments,
      averageAttendanceRate,
      upcomingExams,
    },
    children,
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

export async function getSuperAdminDashboard() {
  const [
    totalStudents,
    totalFaculty,
    totalAdmins,
    totalCourses,
    feeStructures,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { role: UserRole.STUDENT } }),
    prisma.user.count({ where: { role: UserRole.FACULTY } }),
    prisma.user.count({ where: { role: UserRole.ORG_ADMIN } }),
    prisma.courseOffering.count(),
    prisma.feeStructure.count({ where: { isActive: true } }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        organization: { select: { id: true, name: true, slug: true } },
      },
    }),
  ]);

  const organizations = await prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      subscriptionStatus: true,
      isActive: true,
      createdAt: true,
    },
  });

  const studentCounts = await prisma.user.groupBy({
    by: ["organizationId"],
    where: { role: UserRole.STUDENT, organizationId: { not: null } },
    _count: { _all: true },
  });
  const facultyCounts = await prisma.user.groupBy({
    by: ["organizationId"],
    where: { role: UserRole.FACULTY, organizationId: { not: null } },
    _count: { _all: true },
  });

  const pendingInvoices = await prisma.invoice.groupBy({
    by: ["organizationId"],
    where: { status: { in: [PaymentStatus.PENDING, PaymentStatus.OVERDUE] } },
    _sum: { amount: true },
  });

  const orgsWithFeeStructures = await prisma.feeStructure.groupBy({
    by: ["organizationId"],
    where: { isActive: true },
    _count: { _all: true },
  });
  const feeOrgSet = new Set(orgsWithFeeStructures.map((r) => r.organizationId));

  const studentCountMap = new Map(studentCounts.map((s) => [s.organizationId, s._count._all]));
  const facultyCountMap = new Map(facultyCounts.map((s) => [s.organizationId, s._count._all]));
  const pendingMap = new Map(pendingInvoices.map((i) => [i.organizationId, Number(i._sum.amount || 0)]));

  const totalColleges = organizations.length;
  const activeColleges = organizations.filter((o) => o.isActive).length;
  let totalPendingRevenue = 0;
  let tenantsWithFeeStructure = 0;

  const tableData = organizations.map((org) => {
    const students = studentCountMap.get(org.id) || 0;
    const faculty = facultyCountMap.get(org.id) || 0;
    const pendingPayment = pendingMap.get(org.id) || 0;
    const hasFeeStructure = feeOrgSet.has(org.id);
    if (hasFeeStructure) tenantsWithFeeStructure += 1;

    totalPendingRevenue += pendingPayment;

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      subscriptionStatus: org.subscriptionStatus,
      isActive: org.isActive,
      students,
      faculty,
      pendingPayment,
      feeStructureMaintained: hasFeeStructure,
    };
  });

  return {
    stats: {
      totalColleges,
      activeColleges,
      totalPendingRevenue,
      totalStudents,
      totalFaculty,
      totalAdmins,
      totalCourses,
      activeFeeStructures: feeStructures,
      tenantsWithFeeStructure,
      tenantsMissingFeeStructure: Math.max(0, totalColleges - tenantsWithFeeStructure),
    },
    colleges: tableData,
    recentActivity,
  };
}
