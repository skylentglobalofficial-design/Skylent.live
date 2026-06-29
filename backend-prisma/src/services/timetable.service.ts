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
