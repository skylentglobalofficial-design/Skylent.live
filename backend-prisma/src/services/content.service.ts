import {
  ContentType,
  ItemProgressStatus,
  ItemType,
  UserRole,
} from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function canManageCourse(actor: Actor) {
  const managerRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY];
  return managerRoles.includes(actor.role);
}

type ResourceItemType = "FILE" | "LINK" | "CONTENT" | "FOLDER";

async function assertCourseAccess(params: {
  organizationId: string;
  courseOfferingId: string;
  actor: Actor;
  requireManage?: boolean;
}) {
  const courseOffering = await prisma.courseOffering.findFirst({
    where: {
      id: params.courseOfferingId,
      organizationId: params.organizationId,
    },
    select: {
      id: true,
      subjectId: true,
      title: true,
      teachingAssignments: {
        where: { facultyId: params.actor.id },
        select: { id: true },
      },
      enrollments: {
        where: { studentId: params.actor.id },
        select: { id: true },
      },
    },
  });

  if (!courseOffering) {
    throw ApiError.notFound("Course offering not found");
  }

  if (params.actor.role === UserRole.SUPER_ADMIN || params.actor.role === UserRole.ORG_ADMIN) {
    return courseOffering;
  }

  if (params.actor.role === UserRole.FACULTY) {
    const assigned = courseOffering.teachingAssignments.length > 0;
    if (!assigned) {
      throw ApiError.forbidden("Faculty is not assigned to this course");
    }
    return courseOffering;
  }

  if (params.requireManage) {
    throw ApiError.forbidden();
  }

  if (params.actor.role === UserRole.STUDENT && courseOffering.enrollments.length > 0) {
    return courseOffering;
  }

  throw ApiError.forbidden();
}

export async function getCourseContent(input: {
  organizationId: string;
  courseOfferingId: string;
  actor: Actor;
}) {
  await assertCourseAccess(input);

  await prisma.courseEnrollment.updateMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      studentId: input.actor.id,
    },
    data: { lastAccessedAt: new Date() },
  });

  return prisma.courseOffering.findFirst({
    where: {
      id: input.courseOfferingId,
      organizationId: input.organizationId,
    },
    include: {
      subject: { select: { id: true, name: true, code: true } },
      batch: { select: { id: true, name: true } },
      teachingAssignments: {
        include: {
          faculty: { select: { id: true, name: true, email: true } },
        },
      },
      contentSections: {
        orderBy: { position: "asc" },
        include: {
          items: {
            orderBy: { position: "asc" },
            include: {
              content: true,
              video: true,
              progress: {
                where: { studentId: input.actor.id },
              },
            },
          },
        },
      },
    },
  });
}

export async function createContentSection(input: {
  organizationId: string;
  courseOfferingId: string;
  actor: Actor;
  title: string;
  description?: string;
  position?: number;
  isPublished?: boolean;
}) {
  await assertCourseAccess({ ...input, requireManage: true });

  return prisma.contentSection.create({
    data: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      title: input.title,
      description: input.description,
      position: input.position ?? 0,
      isPublished: input.isPublished ?? false,
    },
  });
}

async function getSectionForManage(input: {
  organizationId: string;
  sectionId: string;
  actor: Actor;
}) {
  const section = await prisma.contentSection.findFirst({
    where: {
      id: input.sectionId,
      organizationId: input.organizationId,
    },
    include: {
      courseOffering: { select: { id: true, subjectId: true } },
    },
  });

  if (!section) {
    throw ApiError.notFound("Content section not found");
  }

  await assertCourseAccess({
    organizationId: input.organizationId,
    courseOfferingId: section.courseOfferingId,
    actor: input.actor,
    requireManage: true,
  });

  return section;
}

export async function createTextItem(input: {
  organizationId: string;
  sectionId: string;
  actor: Actor;
  title: string;
  bodyText: string;
  position?: number;
  isPublished?: boolean;
  isMandatory?: boolean;
}) {
  const section = await getSectionForManage(input);

  return prisma.item.create({
    data: {
      organizationId: input.organizationId,
      sectionId: input.sectionId,
      courseOfferingId: section.courseOfferingId,
      subjectId: section.courseOffering.subjectId,
      type: ItemType.TEXT,
      title: input.title,
      bodyText: input.bodyText,
      position: input.position ?? 0,
      isPublished: input.isPublished ?? false,
      isMandatory: input.isMandatory ?? true,
    },
  });
}

export async function createResourceItem(input: {
  organizationId: string;
  sectionId: string;
  actor: Actor;
  title: string;
  resourceType: ResourceItemType;
  contentType?: ContentType;
  fileUrl?: string;
  fileSize?: number;
  description?: string;
  position?: number;
  isPublished?: boolean;
  isMandatory?: boolean;
}) {
  const section = await getSectionForManage(input);

  if (input.resourceType === ItemType.FOLDER) {
    return prisma.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: input.sectionId,
        courseOfferingId: section.courseOfferingId,
        subjectId: section.courseOffering.subjectId,
        type: ItemType.FOLDER,
        title: input.title,
        bodyText: input.description,
        position: input.position ?? 0,
        isPublished: input.isPublished ?? false,
        isMandatory: input.isMandatory ?? true,
      },
    });
  }

  if (!input.fileUrl) {
    throw ApiError.badRequest("fileUrl is required for file/link content");
  }

  return prisma.$transaction(async (tx) => {
    const content = await tx.learningContent.create({
      data: {
        organizationId: input.organizationId,
        courseOfferingId: section.courseOfferingId,
        subjectId: section.courseOffering.subjectId,
        uploadedById: input.actor.id,
        title: input.title,
        description: input.description,
        type: input.contentType ?? (input.resourceType === ItemType.LINK ? ContentType.LINK : ContentType.PDF),
        fileUrl: input.fileUrl!,
        fileSize: input.fileSize,
      },
    });

    return tx.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: input.sectionId,
        courseOfferingId: section.courseOfferingId,
        subjectId: section.courseOffering.subjectId,
        type: input.resourceType,
        title: input.title,
        contentId: content.id,
        position: input.position ?? 0,
        isPublished: input.isPublished ?? false,
        isMandatory: input.isMandatory ?? true,
      },
      include: { content: true },
    });
  });
}

export async function createVideoItem(input: {
  organizationId: string;
  sectionId: string;
  actor: Actor;
  title: string;
  streamUrl: string;
  posterUrl?: string;
  durationSec: number;
  provider?: string;
  providerAssetId?: string;
  position?: number;
  isPublished?: boolean;
  isMandatory?: boolean;
}) {
  const section = await getSectionForManage(input);

  return prisma.$transaction(async (tx) => {
    const video = await tx.video.create({
      data: {
        organizationId: input.organizationId,
        courseOfferingId: section.courseOfferingId,
        streamUrl: input.streamUrl,
        posterUrl: input.posterUrl,
        durationSec: input.durationSec,
        provider: input.provider,
        providerAssetId: input.providerAssetId,
      },
    });

    return tx.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: input.sectionId,
        courseOfferingId: section.courseOfferingId,
        subjectId: section.courseOffering.subjectId,
        type: ItemType.VIDEO,
        title: input.title,
        videoId: video.id,
        position: input.position ?? 0,
        durationMin: Math.ceil(input.durationSec / 60),
        isPublished: input.isPublished ?? false,
        isMandatory: input.isMandatory ?? true,
      },
      include: { video: true },
    });
  });
}

export async function updateItemProgress(input: {
  organizationId: string;
  itemId: string;
  studentId: string;
  status: ItemProgressStatus;
  score?: number;
}) {
  const item = await prisma.item.findFirst({
    where: {
      id: input.itemId,
      organizationId: input.organizationId,
    },
    select: { id: true, courseOfferingId: true },
  });

  if (!item) {
    throw ApiError.notFound("Item not found");
  }

  const enrollment = await prisma.courseEnrollment.findUnique({
    where: {
      studentId_courseOfferingId: {
        studentId: input.studentId,
        courseOfferingId: item.courseOfferingId,
      },
    },
  });

  if (!enrollment) {
    throw ApiError.forbidden("Student is not enrolled in this course");
  }

  const now = new Date();

  return prisma.itemProgress.upsert({
    where: {
      studentId_itemId: {
        studentId: input.studentId,
        itemId: input.itemId,
      },
    },
    create: {
      organizationId: input.organizationId,
      studentId: input.studentId,
      itemId: input.itemId,
      status: input.status,
      score: input.score,
      startedAt: input.status === ItemProgressStatus.NOT_STARTED ? null : now,
      completedAt: input.status === ItemProgressStatus.COMPLETED ? now : null,
    },
    update: {
      status: input.status,
      score: input.score,
      startedAt: input.status === ItemProgressStatus.NOT_STARTED ? undefined : now,
      completedAt: input.status === ItemProgressStatus.COMPLETED ? now : null,
    },
  });
}

export async function updateVideoWatch(input: {
  organizationId: string;
  videoId: string;
  studentId: string;
  lastPositionSec: number;
  watchedPct: number;
}) {
  const video = await prisma.video.findFirst({
    where: {
      id: input.videoId,
      organizationId: input.organizationId,
    },
    select: { courseOfferingId: true },
  });

  if (!video) {
    throw ApiError.notFound("Video not found");
  }

  if (video.courseOfferingId) {
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        studentId_courseOfferingId: {
          studentId: input.studentId,
          courseOfferingId: video.courseOfferingId,
        },
      },
    });

    if (!enrollment) {
      throw ApiError.forbidden("Student is not enrolled in this course");
    }
  }

  return prisma.videoWatch.upsert({
    where: {
      studentId_videoId: {
        studentId: input.studentId,
        videoId: input.videoId,
      },
    },
    create: {
      organizationId: input.organizationId,
      studentId: input.studentId,
      videoId: input.videoId,
      lastPositionSec: input.lastPositionSec,
      watchedPct: input.watchedPct,
    },
    update: {
      lastPositionSec: input.lastPositionSec,
      watchedPct: input.watchedPct,
    },
  });
}
