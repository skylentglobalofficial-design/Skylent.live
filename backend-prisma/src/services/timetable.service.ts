import {
  DayOfWeek,
  ImportJobStatus,
  ImportJobType,
  RoomType,
  TimetableStatus,
  UserRole,
} from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function assertCanManageTimetable(actor: Actor) {
  const managerRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN];
  if (!managerRoles.includes(actor.role)) {
    throw ApiError.forbidden("Only organization admins can manage timetables");
  }
}

function assertValidTimeRange(startTime: string, endTime: string) {
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
    throw ApiError.badRequest("Time must use HH:mm format");
  }
  if (startTime >= endTime) {
    throw ApiError.badRequest("startTime must be before endTime");
  }
}

export function createRoom(input: {
  organizationId: string;
  actor: Actor;
  name: string;
  code?: string;
  type?: RoomType;
  capacity?: number;
}) {
  assertCanManageTimetable(input.actor);

  return prisma.room.create({
    data: {
      organizationId: input.organizationId,
      name: input.name,
      code: input.code,
      type: input.type ?? RoomType.CLASSROOM,
      capacity: input.capacity,
    },
  });
}

export function listRooms(organizationId: string) {
  return prisma.room.findMany({
    where: { organizationId, isActive: true },
    orderBy: { name: "asc" },
  });
}

export function createTimetable(input: {
  organizationId: string;
  actor: Actor;
  batchId: string;
  academicYearId: string;
  semesterId: string;
  version?: number;
}) {
  assertCanManageTimetable(input.actor);

  return prisma.timetable.create({
    data: {
      organizationId: input.organizationId,
      batchId: input.batchId,
      academicYearId: input.academicYearId,
      semesterId: input.semesterId,
      version: input.version ?? 1,
    },
  });
}

export function listTimetables(input: {
  organizationId: string;
  batchId?: string;
  semesterId?: string;
  status?: TimetableStatus;
}) {
  return prisma.timetable.findMany({
    where: {
      organizationId: input.organizationId,
      batchId: input.batchId,
      semesterId: input.semesterId,
      status: input.status,
    },
    orderBy: [{ updatedAt: "desc" }],
    include: {
      batch: { select: { id: true, name: true } },
      semester: { select: { id: true, name: true } },
      periods: {
        orderBy: [{ day: "asc" }, { startTime: "asc" }],
        include: {
          courseOffering: { select: { id: true, title: true } },
          subject: { select: { id: true, name: true, code: true } },
          teacher: { select: { id: true, name: true, email: true } },
          room: { select: { id: true, name: true, code: true } },
        },
      },
    },
  });
}

async function assertNoTimetableClash(input: {
  organizationId: string;
  timetableId: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  teacherId?: string;
  roomId?: string;
}) {
  const overlappingSameClass = await prisma.timetablePeriod.findFirst({
    where: {
      timetableId: input.timetableId,
      day: input.day,
      startTime: { lt: input.endTime },
      endTime: { gt: input.startTime },
    },
  });

  if (overlappingSameClass) {
    throw ApiError.conflict("Class already has a period at this time");
  }

  if (input.teacherId) {
    const teacherClash = await prisma.timetablePeriod.findFirst({
      where: {
        teacherId: input.teacherId,
        day: input.day,
        startTime: { lt: input.endTime },
        endTime: { gt: input.startTime },
        timetable: { organizationId: input.organizationId, status: TimetableStatus.PUBLISHED },
      },
    });

    if (teacherClash) {
      throw ApiError.conflict("Teacher already has a class at this time");
    }
  }

  if (input.roomId) {
    const roomClash = await prisma.timetablePeriod.findFirst({
      where: {
        roomId: input.roomId,
        day: input.day,
        startTime: { lt: input.endTime },
        endTime: { gt: input.startTime },
        timetable: { organizationId: input.organizationId, status: TimetableStatus.PUBLISHED },
      },
    });

    if (roomClash) {
      throw ApiError.conflict("Room is already booked at this time");
    }
  }
}

export async function addTimetablePeriod(input: {
  organizationId: string;
  actor: Actor;
  timetableId: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  courseOfferingId?: string;
  teachingAssignmentId?: string;
  subjectId?: string;
  teacherId?: string;
  roomId?: string;
}) {
  assertCanManageTimetable(input.actor);
  assertValidTimeRange(input.startTime, input.endTime);

  const timetable = await prisma.timetable.findFirst({
    where: { id: input.timetableId, organizationId: input.organizationId },
  });

  if (!timetable) {
    throw ApiError.notFound("Timetable not found");
  }

  await assertNoTimetableClash(input);

  return prisma.timetablePeriod.create({
    data: {
      timetableId: input.timetableId,
      day: input.day,
      startTime: input.startTime,
      endTime: input.endTime,
      courseOfferingId: input.courseOfferingId,
      teachingAssignmentId: input.teachingAssignmentId,
      subjectId: input.subjectId,
      teacherId: input.teacherId,
      roomId: input.roomId,
    },
  });
}

type TimetablePeriodInput = {
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  courseOfferingId?: string;
  teachingAssignmentId?: string;
  subjectId?: string;
  teacherId?: string;
  roomId?: string;
};

function assertNoInternalPeriodClashes(periods: TimetablePeriodInput[]) {
  for (let i = 0; i < periods.length; i += 1) {
    for (let j = i + 1; j < periods.length; j += 1) {
      const first = periods[i];
      const second = periods[j];
      if (
        first.day === second.day &&
        first.startTime < second.endTime &&
        first.endTime > second.startTime
      ) {
        throw ApiError.conflict(`Imported rows ${i + 1} and ${j + 1} overlap`);
      }
    }
  }
}

async function assertTimetablePeriodReferences(input: {
  organizationId: string;
  batchId: string;
  periods: TimetablePeriodInput[];
}) {
  const courseOfferingIds = [...new Set(input.periods.flatMap((period) => period.courseOfferingId ?? []))];
  const teachingAssignmentIds = [
    ...new Set(input.periods.flatMap((period) => period.teachingAssignmentId ?? [])),
  ];
  const subjectIds = [...new Set(input.periods.flatMap((period) => period.subjectId ?? []))];
  const teacherIds = [...new Set(input.periods.flatMap((period) => period.teacherId ?? []))];
  const roomIds = [...new Set(input.periods.flatMap((period) => period.roomId ?? []))];

  const [courseOfferings, teachingAssignments, subjects, teachers, rooms] = await Promise.all([
    courseOfferingIds.length
      ? prisma.courseOffering.count({
          where: {
            id: { in: courseOfferingIds },
            organizationId: input.organizationId,
            batchId: input.batchId,
          },
        })
      : 0,
    teachingAssignmentIds.length
      ? prisma.teachingAssignment.count({
          where: {
            id: { in: teachingAssignmentIds },
            organizationId: input.organizationId,
            courseOffering: { batchId: input.batchId },
          },
        })
      : 0,
    subjectIds.length
      ? prisma.subject.count({
          where: { id: { in: subjectIds }, organizationId: input.organizationId },
        })
      : 0,
    teacherIds.length
      ? prisma.user.count({
          where: {
            id: { in: teacherIds },
            organizationId: input.organizationId,
            role: UserRole.FACULTY,
          },
        })
      : 0,
    roomIds.length
      ? prisma.room.count({
          where: { id: { in: roomIds }, organizationId: input.organizationId },
        })
      : 0,
  ]);

  if (courseOfferings !== courseOfferingIds.length) {
    throw ApiError.badRequest("One or more courseOfferingId values are invalid for this timetable");
  }
  if (teachingAssignments !== teachingAssignmentIds.length) {
    throw ApiError.badRequest("One or more teachingAssignmentId values are invalid");
  }
  if (subjects !== subjectIds.length) {
    throw ApiError.badRequest("One or more subjectId values are invalid");
  }
  if (teachers !== teacherIds.length) {
    throw ApiError.badRequest("One or more teacherId values are invalid");
  }
  if (rooms !== roomIds.length) {
    throw ApiError.badRequest("One or more roomId values are invalid");
  }
}

async function assertNoExternalTimetableClashes(input: {
  organizationId: string;
  timetableId: string;
  periods: TimetablePeriodInput[];
}) {
  for (const [index, period] of input.periods.entries()) {
    if (period.teacherId) {
      const teacherClash = await prisma.timetablePeriod.findFirst({
        where: {
          timetableId: { not: input.timetableId },
          teacherId: period.teacherId,
          day: period.day,
          startTime: { lt: period.endTime },
          endTime: { gt: period.startTime },
          timetable: {
            organizationId: input.organizationId,
            status: TimetableStatus.PUBLISHED,
          },
        },
      });

      if (teacherClash) {
        throw ApiError.conflict(`Teacher has a published class clash at imported row ${index + 1}`);
      }
    }

    if (period.roomId) {
      const roomClash = await prisma.timetablePeriod.findFirst({
        where: {
          timetableId: { not: input.timetableId },
          roomId: period.roomId,
          day: period.day,
          startTime: { lt: period.endTime },
          endTime: { gt: period.startTime },
          timetable: {
            organizationId: input.organizationId,
            status: TimetableStatus.PUBLISHED,
          },
        },
      });

      if (roomClash) {
        throw ApiError.conflict(`Room has a published booking clash at imported row ${index + 1}`);
      }
    }
  }
}

export async function importTimetablePeriods(input: {
  organizationId: string;
  actor: Actor;
  timetableId: string;
  periods: TimetablePeriodInput[];
  replaceExisting?: boolean;
  importJobId?: string;
}) {
  assertCanManageTimetable(input.actor);

  if (input.periods.length === 0) {
    throw ApiError.badRequest("At least one timetable period is required");
  }

  const timetable = await prisma.timetable.findFirst({
    where: { id: input.timetableId, organizationId: input.organizationId },
  });

  if (!timetable) {
    throw ApiError.notFound("Timetable not found");
  }

  for (const period of input.periods) {
    assertValidTimeRange(period.startTime, period.endTime);
  }

  assertNoInternalPeriodClashes(input.periods);
  await assertTimetablePeriodReferences({
    organizationId: input.organizationId,
    batchId: timetable.batchId,
    periods: input.periods,
  });
  await assertNoExternalTimetableClashes(input);

  if (input.importJobId) {
    const importJob = await prisma.importJob.findFirst({
      where: {
        id: input.importJobId,
        organizationId: input.organizationId,
        type: ImportJobType.TIMETABLE,
      },
      select: { id: true },
    });

    if (!importJob) {
      throw ApiError.notFound("Timetable import job not found");
    }
  }

  if (!input.replaceExisting) {
    for (const [index, period] of input.periods.entries()) {
      const existing = await prisma.timetablePeriod.findFirst({
        where: {
          timetableId: input.timetableId,
          day: period.day,
          startTime: { lt: period.endTime },
          endTime: { gt: period.startTime },
        },
      });

      if (existing) {
        throw ApiError.conflict(`Existing class period overlaps imported row ${index + 1}`);
      }
    }
  }

  return prisma.$transaction(async (tx) => {
    if (input.importJobId) {
      await tx.importJob.updateMany({
        where: {
          id: input.importJobId,
          organizationId: input.organizationId,
          type: ImportJobType.TIMETABLE,
        },
        data: { status: ImportJobStatus.VALIDATING },
      });
    }

    if (input.replaceExisting) {
      await tx.timetablePeriod.deleteMany({
        where: { timetableId: input.timetableId },
      });
    }

    await tx.timetablePeriod.createMany({
      data: input.periods.map((period) => ({
        timetableId: input.timetableId,
        day: period.day,
        startTime: period.startTime,
        endTime: period.endTime,
        courseOfferingId: period.courseOfferingId,
        teachingAssignmentId: period.teachingAssignmentId,
        subjectId: period.subjectId,
        teacherId: period.teacherId,
        roomId: period.roomId,
      })),
    });

    if (input.importJobId) {
      await tx.importJob.update({
        where: { id: input.importJobId },
        data: {
          status: ImportJobStatus.IMPORTED,
          summary: {
            importedPeriods: input.periods.length,
            replacedExisting: input.replaceExisting ?? false,
          },
        },
      });
    }

    return tx.timetablePeriod.findMany({
      where: { timetableId: input.timetableId },
      orderBy: [{ day: "asc" }, { startTime: "asc" }],
      include: {
        courseOffering: { select: { id: true, title: true } },
        teacher: { select: { id: true, name: true, email: true } },
        room: { select: { id: true, name: true, code: true } },
      },
    });
  });
}

export async function publishTimetable(input: {
  organizationId: string;
  actor: Actor;
  timetableId: string;
}) {
  assertCanManageTimetable(input.actor);

  const timetable = await prisma.timetable.findFirst({
    where: { id: input.timetableId, organizationId: input.organizationId },
  });

  if (!timetable) {
    throw ApiError.notFound("Timetable not found");
  }

  return prisma.$transaction(async (tx) => {
    await tx.timetable.updateMany({
      where: {
        organizationId: input.organizationId,
        batchId: timetable.batchId,
        academicYearId: timetable.academicYearId,
        semesterId: timetable.semesterId,
        status: TimetableStatus.PUBLISHED,
      },
      data: { status: TimetableStatus.ARCHIVED },
    });

    return tx.timetable.update({
      where: { id: input.timetableId },
      data: { status: TimetableStatus.PUBLISHED },
    });
  });
}

export function createImportJob(input: {
  organizationId: string;
  actor: Actor;
  type: ImportJobType;
  fileUrl: string;
}) {
  assertCanManageTimetable(input.actor);

  return prisma.importJob.create({
    data: {
      organizationId: input.organizationId,
      uploadedById: input.actor.id,
      type: input.type,
      fileUrl: input.fileUrl,
    },
  });
}

export function listImportJobs(input: {
  organizationId: string;
  type?: ImportJobType;
  status?: ImportJobStatus;
}) {
  return prisma.importJob.findMany({
    where: {
      organizationId: input.organizationId,
      type: input.type,
      status: input.status,
    },
    orderBy: { createdAt: "desc" },
    include: {
      uploadedBy: { select: { id: true, name: true, email: true } },
    },
  });
}
