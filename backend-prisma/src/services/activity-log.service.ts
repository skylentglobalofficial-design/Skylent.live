import { prisma } from "../lib/prisma.js";

export function recordActivityLog(input: {
  userId: string;
  organizationId?: string | null;
  action: string;
  details?: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  return prisma.activityLog.create({
    data: {
      userId: input.userId,
      organizationId: input.organizationId,
      action: input.action,
      details: input.details,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });
}

export function listActivityLogs(input: {
  /** Omit for platform-wide logs (super admin only). */
  organizationId?: string | null;
  userId?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, input.page ?? 1);
  const limit = Math.min(100, Math.max(1, input.limit ?? 30));

  return prisma.activityLog.findMany({
    where: {
      ...(input.organizationId
        ? { organizationId: input.organizationId }
        : {}),
      userId: input.userId,
      action: input.action,
      ...(input.startDate || input.endDate
        ? {
            createdAt: {
              gte: input.startDate,
              lte: input.endDate,
            },
          }
        : {}),
    },
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
      organization: { select: { id: true, name: true, slug: true } },
    },
  });
}
