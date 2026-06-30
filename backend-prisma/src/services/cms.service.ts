import { UserRole } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function assertCanManageCms(actor: Actor) {
  if (actor.role !== UserRole.SUPER_ADMIN && actor.role !== UserRole.ORG_ADMIN) {
    throw ApiError.forbidden("Only organization admins can manage CMS content");
  }
}

export function listPublishedCmsContent(input: {
  organizationId: string;
  type?: string;
}) {
  return prisma.cmsContent.findMany({
    where: {
      organizationId: input.organizationId,
      type: input.type,
      isPublished: true,
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export function listCmsContent(input: {
  organizationId: string;
  type?: string;
  isPublished?: boolean;
}) {
  return prisma.cmsContent.findMany({
    where: {
      organizationId: input.organizationId,
      type: input.type,
      isPublished: input.isPublished,
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export function createCmsContent(input: {
  organizationId: string;
  actor: Actor;
  type: string;
  title?: string;
  body?: string;
  imageUrl?: string;
  linkUrl?: string;
  isPublished?: boolean;
  sortOrder?: number;
}) {
  assertCanManageCms(input.actor);

  return prisma.cmsContent.create({
    data: {
      organizationId: input.organizationId,
      type: input.type,
      title: input.title,
      body: input.body,
      imageUrl: input.imageUrl,
      linkUrl: input.linkUrl,
      isPublished: input.isPublished ?? false,
      sortOrder: input.sortOrder ?? 0,
    },
  });
}

export async function updateCmsContent(input: {
  organizationId: string;
  actor: Actor;
  id: string;
  type?: string;
  title?: string | null;
  body?: string | null;
  imageUrl?: string | null;
  linkUrl?: string | null;
  isPublished?: boolean;
  sortOrder?: number;
}) {
  assertCanManageCms(input.actor);
  const { organizationId, actor: _actor, id, ...updates } = input;

  const result = await prisma.cmsContent.updateMany({
    where: { id, organizationId },
    data: updates,
  });

  if (result.count === 0) {
    throw ApiError.notFound("CMS content not found");
  }

  return prisma.cmsContent.findUnique({ where: { id } });
}

export async function deleteCmsContent(input: {
  organizationId: string;
  actor: Actor;
  id: string;
}) {
  assertCanManageCms(input.actor);

  const result = await prisma.cmsContent.deleteMany({
    where: { id: input.id, organizationId: input.organizationId },
  });

  if (result.count === 0) {
    throw ApiError.notFound("CMS content not found");
  }

  return { id: input.id };
}
