import {
  ContentType,
  CourseEnrollmentStatus,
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
      mode: true,
      isCertificateEnabled: true,
      minWatchPct: true,
      certificateTitle: true,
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

  if (
    (params.actor.role === UserRole.STUDENT || params.actor.role === UserRole.OPEN_STUDENT) &&
    courseOffering.enrollments.length > 0
  ) {
    return courseOffering;
  }

  throw ApiError.forbidden();
}

/**
 * progressPct = completed mandatory published items / total mandatory published items * 100
 */
export async function recomputeCourseProgress(input: {
  organizationId: string;
  courseOfferingId: string;
  studentId: string;
}) {
  const mandatoryItems = await prisma.item.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      isPublished: true,
      isMandatory: true,
    },
    select: { id: true },
  });

  const total = mandatoryItems.length;
  let completed = 0;

  if (total > 0) {
    completed = await prisma.itemProgress.count({
      where: {
        studentId: input.studentId,
        organizationId: input.organizationId,
        status: ItemProgressStatus.COMPLETED,
        itemId: { in: mandatoryItems.map((item) => item.id) },
      },
    });
  }

  const progressPct = total === 0 ? 0 : Math.round((completed / total) * 10000) / 100;
  const now = new Date();

  await prisma.courseEnrollment.updateMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      studentId: input.studentId,
    },
    data: {
      progressPct,
      lastAccessedAt: now,
      ...(progressPct >= 100
        ? { status: CourseEnrollmentStatus.COMPLETED }
        : {}),
    },
  });

  return { progressPct, completedCount: completed, totalCount: total };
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
      semester: { select: { id: true, name: true } },
      enrollments: {
        where: { studentId: input.actor.id },
        select: {
          id: true,
          progressPct: true,
          status: true,
          lastAccessedAt: true,
        },
        take: 1,
      },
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
              video: {
                include: {
                  watches: {
                    where: { studentId: input.actor.id },
                    take: 1,
                  },
                },
              },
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

export async function getCourseProgress(input: {
  organizationId: string;
  courseOfferingId: string;
  actor: Actor;
}) {
  await assertCourseAccess(input);

  const offering = await prisma.courseOffering.findFirst({
    where: {
      id: input.courseOfferingId,
      organizationId: input.organizationId,
    },
    select: {
      id: true,
      title: true,
      mode: true,
      isCertificateEnabled: true,
      minWatchPct: true,
      certificateTitle: true,
      subject: { select: { id: true, name: true, code: true } },
    },
  });

  if (!offering) {
    throw ApiError.notFound("Course offering not found");
  }

  const enrollment = await prisma.courseEnrollment.findUnique({
    where: {
      studentId_courseOfferingId: {
        studentId: input.actor.id,
        courseOfferingId: input.courseOfferingId,
      },
    },
    select: {
      id: true,
      progressPct: true,
      status: true,
      lastAccessedAt: true,
    },
  });

  // Live recompute for students so UI stays accurate
  let progress = {
    progressPct: enrollment?.progressPct ?? 0,
    completedCount: 0,
    totalCount: 0,
  };

  if (enrollment) {
    progress = await recomputeCourseProgress({
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      studentId: input.actor.id,
    });
  }

  const items = await prisma.item.findMany({
    where: {
      courseOfferingId: input.courseOfferingId,
      organizationId: input.organizationId,
      isPublished: true,
    },
    orderBy: [{ section: { position: "asc" } }, { position: "asc" }],
    select: {
      id: true,
      title: true,
      type: true,
      isMandatory: true,
      sectionId: true,
      videoId: true,
      progress: {
        where: { studentId: input.actor.id },
        select: { status: true, completedAt: true, score: true },
      },
      video: {
        select: {
          id: true,
          durationSec: true,
          watches: {
            where: { studentId: input.actor.id },
            select: { watchedPct: true, lastPositionSec: true },
            take: 1,
          },
        },
      },
    },
  });

  const certificate = enrollment
    ? await prisma.courseCertificate.findUnique({
        where: {
          studentId_courseOfferingId: {
            studentId: input.actor.id,
            courseOfferingId: input.courseOfferingId,
          },
        },
      })
    : null;

  const eligibleForCertificate =
    Boolean(offering.isCertificateEnabled) &&
    progress.progressPct >= 100 &&
    Boolean(enrollment);

  return {
    course: offering,
    enrollment: enrollment
      ? { ...enrollment, progressPct: progress.progressPct }
      : null,
    progress,
    items: items.map((item) => ({
      id: item.id,
      title: item.title,
      type: item.type,
      isMandatory: item.isMandatory,
      sectionId: item.sectionId,
      status: item.progress[0]?.status ?? ItemProgressStatus.NOT_STARTED,
      completedAt: item.progress[0]?.completedAt ?? null,
      watchedPct: item.video?.watches[0]?.watchedPct ?? 0,
      lastPositionSec: item.video?.watches[0]?.lastPositionSec ?? 0,
      videoId: item.videoId,
    })),
    certificate,
    eligibleForCertificate,
    hasCertificate: Boolean(certificate),
  };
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
        type:
          input.contentType ??
          (input.resourceType === ItemType.LINK ? ContentType.LINK : ContentType.PDF),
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

async function markItemCompleted(input: {
  organizationId: string;
  itemId: string;
  studentId: string;
  score?: number;
}) {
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
      status: ItemProgressStatus.COMPLETED,
      score: input.score,
      startedAt: now,
      completedAt: now,
    },
    update: {
      status: ItemProgressStatus.COMPLETED,
      score: input.score,
      completedAt: now,
    },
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

  const progress = await prisma.itemProgress.upsert({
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

  const courseProgress = await recomputeCourseProgress({
    organizationId: input.organizationId,
    courseOfferingId: item.courseOfferingId,
    studentId: input.studentId,
  });

  return { ...progress, courseProgress };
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
    select: {
      id: true,
      courseOfferingId: true,
      item: { select: { id: true } },
      courseOffering: {
        select: { minWatchPct: true },
      },
    },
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

  const existing = await prisma.videoWatch.findUnique({
    where: {
      studentId_videoId: {
        studentId: input.studentId,
        videoId: input.videoId,
      },
    },
  });

  const clampedPct = Math.min(100, Math.max(0, input.watchedPct));
  // Never decrease watched % (anti-skip rewind abuse for completion)
  const watchedPct = Math.max(existing?.watchedPct ?? 0, clampedPct);
  const lastPositionSec = Math.max(0, Math.floor(input.lastPositionSec));

  const watch = await prisma.videoWatch.upsert({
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
      lastPositionSec,
      watchedPct,
    },
    update: {
      lastPositionSec,
      watchedPct,
    },
  });

  const minWatchPct = video.courseOffering?.minWatchPct ?? 90;
  let itemCompleted = false;
  let courseProgress: { progressPct: number; completedCount: number; totalCount: number } | null =
    null;

  if (video.item?.id && watchedPct >= minWatchPct) {
    await markItemCompleted({
      organizationId: input.organizationId,
      itemId: video.item.id,
      studentId: input.studentId,
    });
    itemCompleted = true;

    if (video.courseOfferingId) {
      courseProgress = await recomputeCourseProgress({
        organizationId: input.organizationId,
        courseOfferingId: video.courseOfferingId,
        studentId: input.studentId,
      });
    }
  } else if (video.item?.id && watchedPct > 0) {
    // Mark in progress if not already completed
    const current = await prisma.itemProgress.findUnique({
      where: {
        studentId_itemId: {
          studentId: input.studentId,
          itemId: video.item.id,
        },
      },
    });

    if (!current || current.status === ItemProgressStatus.NOT_STARTED) {
      const now = new Date();
      await prisma.itemProgress.upsert({
        where: {
          studentId_itemId: {
            studentId: input.studentId,
            itemId: video.item.id,
          },
        },
        create: {
          organizationId: input.organizationId,
          studentId: input.studentId,
          itemId: video.item.id,
          status: ItemProgressStatus.IN_PROGRESS,
          startedAt: now,
        },
        update: {
          status: ItemProgressStatus.IN_PROGRESS,
          startedAt: current?.startedAt ?? now,
        },
      });
    }
  }

  return { ...watch, itemCompleted, minWatchPct, courseProgress };
}
