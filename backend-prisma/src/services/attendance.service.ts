import { AttendanceStatus, UserRole } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function isOrgManager(actor: Actor) {
  return actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.ORG_ADMIN;
}

async function getCourseForAttendance(input: {
  organizationId: string;
  courseOfferingId: string;
  actor: Actor;
}) {
  const courseOffering = await prisma.courseOffering.findFirst({
    where: { id: input.courseOfferingId, organizationId: input.organizationId },
    select: {
      id: true,
      batchId: true,
      title: true,
      teachingAssignments: {
        where: { facultyId: input.actor.id },
        select: { id: true },
      },
    },
  });

  if (!courseOffering) {
    throw ApiError.notFound("Course offering not found");
  }

  if (isOrgManager(input.actor) || courseOffering.teachingAssignments.length > 0) {
    return courseOffering;
  }

  throw ApiError.forbidden("Faculty is not assigned to this course");
}

async function assertSessionAccess(input: {
  organizationId: string;
  sessionId: string;
  actor: Actor;
}) {
  const session = await prisma.attendanceSession.findFirst({
    where: { id: input.sessionId, organizationId: input.organizationId },
    include: {
      courseOffering: {
        select: {
          teachingAssignments: {
            where: { facultyId: input.actor.id },
            select: { id: true },
          },
        },
      },
    },
  });

  if (!session) {
    throw ApiError.notFound("Attendance session not found");
  }

  if (
    isOrgManager(input.actor) ||
    session.takenById === input.actor.id ||
    session.courseOffering.teachingAssignments.length > 0
  ) {
    return session;
  }

  throw ApiError.forbidden();
}

export async function createAttendanceSession(input: {
  organizationId: string;
  courseOfferingId: string;
  actor: Actor;
  date: Date;
  topic?: string;
  teachingAssignmentId?: string;
  timetablePeriodId?: string;
}) {
  const courseOffering = await getCourseForAttendance(input);

  return prisma.attendanceSession.create({
    data: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      batchId: courseOffering.batchId,
      takenById: input.actor.id,
      date: input.date,
      topic: input.topic,
      teachingAssignmentId: input.teachingAssignmentId,
      timetablePeriodId: input.timetablePeriodId,
    },
  });
}

export async function listAttendanceSessions(input: {
  organizationId: string;
  actor: Actor;
  courseOfferingId?: string;
  startDate?: Date;
  endDate?: Date;
}) {
  return prisma.attendanceSession.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      ...(input.startDate || input.endDate
        ? {
            date: {
              gte: input.startDate,
              lte: input.endDate,
            },
          }
        : {}),
      ...(input.actor.role === UserRole.FACULTY && {
        courseOffering: {
          teachingAssignments: { some: { facultyId: input.actor.id } },
        },
      }),
    },
    orderBy: { date: "desc" },
    include: {
      courseOffering: { select: { id: true, title: true } },
      takenBy: { select: { id: true, name: true, email: true } },
      _count: { select: { records: true } },
    },
  });
}

export async function markAttendance(input: {
  organizationId: string;
  sessionId: string;
  actor: Actor;
  records: Array<{
    studentId: string;
    status: AttendanceStatus;
    remarks?: string;
  }>;
}) {
  const session = await assertSessionAccess(input);

  if (session.lockedAt) {
    throw ApiError.badRequest("Attendance session is locked");
  }

  if (input.records.length === 0) {
    throw ApiError.badRequest("At least one attendance record is required");
  }

  return prisma.$transaction(
    input.records.map((record) =>
      prisma.attendanceRecord.upsert({
        where: {
          sessionId_studentId: {
            sessionId: input.sessionId,
            studentId: record.studentId,
          },
        },
        create: {
          sessionId: input.sessionId,
          studentId: record.studentId,
          status: record.status,
          remarks: record.remarks,
        },
        update: {
          status: record.status,
          remarks: record.remarks,
        },
      })
    )
  );
}

export async function lockAttendanceSession(input: {
  organizationId: string;
  sessionId: string;
  actor: Actor;
}) {
  await assertSessionAccess(input);

  return prisma.attendanceSession.update({
    where: { id: input.sessionId },
    data: { lockedAt: new Date() },
  });
}

export async function getStudentAttendanceSummary(input: {
  organizationId: string;
  studentId: string;
  courseOfferingId?: string;
}) {
  const sessions = await prisma.attendanceSession.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      courseOffering: {
        enrollments: { some: { studentId: input.studentId } },
      },
    },
    include: {
      courseOffering: { select: { id: true, title: true } },
      records: {
        where: { studentId: input.studentId },
        select: { status: true },
      },
    },
  });

  const byCourse = new Map<
    string,
    { courseOfferingId: string; title: string; total: number; present: number; absent: number }
  >();

  for (const session of sessions) {
    const current =
      byCourse.get(session.courseOfferingId) ??
      {
        courseOfferingId: session.courseOfferingId,
        title: session.courseOffering.title,
        total: 0,
        present: 0,
        absent: 0,
      };

    const status = session.records[0]?.status ?? AttendanceStatus.ABSENT;
    current.total += 1;
    if (status === AttendanceStatus.PRESENT || status === AttendanceStatus.LATE) {
      current.present += 1;
    } else {
      current.absent += 1;
    }
    byCourse.set(session.courseOfferingId, current);
  }

  return [...byCourse.values()].map((course) => ({
    ...course,
    percentage: course.total ? Math.round((course.present / course.total) * 10000) / 100 : 0,
  }));
}
