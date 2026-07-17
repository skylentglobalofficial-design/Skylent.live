import { UserRole } from "@prisma/client";
import { ApiError } from "./api-error.js";
import { prisma } from "./prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

export function isLearnerRole(role: UserRole) {
  return role === UserRole.STUDENT || role === UserRole.OPEN_STUDENT;
}

export function isOpenStudent(role: UserRole) {
  return role === UserRole.OPEN_STUDENT;
}

/**
 * Resolve tenant organization for a course access.
 * College users use JWT organizationId; open students use enrollment on the offering.
 */
export async function resolveOrgForCourseOffering(
  actor: Actor,
  courseOfferingId: string
): Promise<string> {
  if (actor.role === UserRole.OPEN_STUDENT) {
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        studentId_courseOfferingId: {
          studentId: actor.id,
          courseOfferingId,
        },
      },
      select: { organizationId: true },
    });
    if (!enrollment) {
      throw ApiError.forbidden("You are not enrolled in this course");
    }
    return enrollment.organizationId;
  }

  if (!actor.organizationId) {
    throw ApiError.forbidden("User is not associated with an organization");
  }
  return actor.organizationId;
}

export async function resolveOrgForItem(actor: Actor, itemId: string): Promise<string> {
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    select: { courseOfferingId: true, organizationId: true },
  });
  if (!item) {
    throw ApiError.notFound("Item not found");
  }
  if (actor.role === UserRole.OPEN_STUDENT) {
    return resolveOrgForCourseOffering(actor, item.courseOfferingId);
  }
  if (!actor.organizationId) {
    throw ApiError.forbidden("User is not associated with an organization");
  }
  return actor.organizationId;
}

export async function resolveOrgForVideo(actor: Actor, videoId: string): Promise<string> {
  const video = await prisma.video.findUnique({
    where: { id: videoId },
    select: { courseOfferingId: true, organizationId: true },
  });
  if (!video) {
    throw ApiError.notFound("Video not found");
  }
  if (actor.role === UserRole.OPEN_STUDENT) {
    if (!video.courseOfferingId) {
      throw ApiError.forbidden("Video is not linked to a course");
    }
    return resolveOrgForCourseOffering(actor, video.courseOfferingId);
  }
  if (!actor.organizationId) {
    throw ApiError.forbidden("User is not associated with an organization");
  }
  return actor.organizationId;
}

export async function resolveOrgForCertificate(
  actor: Actor,
  certificateId: string
): Promise<string> {
  if (actor.role === UserRole.OPEN_STUDENT) {
    const cert = await prisma.courseCertificate.findFirst({
      where: { id: certificateId, studentId: actor.id },
      select: { organizationId: true },
    });
    if (!cert) {
      throw ApiError.notFound("Certificate not found");
    }
    return cert.organizationId;
  }
  if (!actor.organizationId) {
    throw ApiError.forbidden("User is not associated with an organization");
  }
  return actor.organizationId;
}
