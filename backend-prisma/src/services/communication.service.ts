import {
  AccountStatus,
  AnnouncementAudience,
  NotificationChannel,
  Prisma,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "@prisma/client";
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

function audienceForRole(role: UserRole): AnnouncementAudience | null {
  switch (role) {
    case UserRole.STUDENT:
      return AnnouncementAudience.STUDENTS;
    case UserRole.FACULTY:
      return AnnouncementAudience.FACULTY;
    case UserRole.ORG_ADMIN:
      return AnnouncementAudience.ORG_ADMINS;
    default:
      return null;
  }
}

function assertManager(actor: Actor) {
  if (!isOrgManager(actor)) {
    throw ApiError.forbidden("Only organization admins can perform this action");
  }
}

export function createAnnouncement(input: {
  organizationId: string;
  actor: Actor;
  title: string;
  body: string;
  audience?: AnnouncementAudience;
  targetId?: string;
  isPinned?: boolean;
  scheduledAt?: Date;
  publishNow?: boolean;
}) {
  assertManager(input.actor);

  return prisma.announcement.create({
    data: {
      organizationId: input.organizationId,
      senderId: input.actor.id,
      title: input.title,
      body: input.body,
      audience: input.audience ?? AnnouncementAudience.ALL,
      targetId: input.targetId,
      isPinned: input.isPinned ?? false,
      scheduledAt: input.scheduledAt,
      publishedAt: input.publishNow === false ? undefined : new Date(),
    },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });
}

export async function listAnnouncementsForUser(input: {
  organizationId: string;
  actor: Actor;
  limit?: number;
}) {
  const now = new Date();
  const user = await prisma.user.findFirst({
    where: { id: input.actor.id, organizationId: input.organizationId },
    select: {
      role: true,
      batchId: true,
      batch: { select: { programId: true } },
    },
  });

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  const roleAudience = audienceForRole(user.role);
  const audienceFilters: Prisma.AnnouncementWhereInput[] = [
    { audience: AnnouncementAudience.ALL },
  ];

  if (roleAudience) {
    audienceFilters.push({ audience: roleAudience });
  }
  if (user.batchId) {
    audienceFilters.push({
      audience: AnnouncementAudience.SPECIFIC_BATCH,
      targetId: user.batchId,
    });
  }
  if (user.batch?.programId) {
    audienceFilters.push({
      audience: AnnouncementAudience.SPECIFIC_PROGRAM,
      targetId: user.batch.programId,
    });
  }

  return prisma.announcement.findMany({
    where: {
      organizationId: input.organizationId,
      isArchived: false,
      OR: audienceFilters,
      AND: [
        {
          OR: [{ publishedAt: { lte: now } }, { scheduledAt: { lte: now } }],
        },
      ],
    },
    take: Math.min(50, Math.max(1, input.limit ?? 20)),
    orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    include: { sender: { select: { id: true, name: true, role: true } } },
  });
}

export function listAnnouncementsForAdmin(input: {
  organizationId: string;
  includeArchived?: boolean;
  audience?: AnnouncementAudience;
}) {
  return prisma.announcement.findMany({
    where: {
      organizationId: input.organizationId,
      audience: input.audience,
      ...(input.includeArchived ? {} : { isArchived: false }),
    },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: { sender: { select: { id: true, name: true, role: true } } },
  });
}

export async function archiveAnnouncement(input: {
  organizationId: string;
  announcementId: string;
  actor: Actor;
}) {
  assertManager(input.actor);

  const result = await prisma.announcement.updateMany({
    where: { id: input.announcementId, organizationId: input.organizationId },
    data: { isArchived: true },
  });

  if (result.count === 0) {
    throw ApiError.notFound("Announcement not found");
  }

  return prisma.announcement.findUnique({ where: { id: input.announcementId } });
}

export async function createNotification(input: {
  organizationId: string;
  actor: Actor;
  title: string;
  body: string;
  channel?: NotificationChannel;
  userIds?: string[];
  role?: UserRole;
  batchId?: string;
  programId?: string;
}) {
  assertManager(input.actor);

  const recipientWhere: Prisma.UserWhereInput = {
    organizationId: input.organizationId,
    status: AccountStatus.ACTIVE,
  };

  if (input.userIds?.length) {
    recipientWhere.id = { in: [...new Set(input.userIds)] };
  } else if (input.role) {
    recipientWhere.role = input.role;
  } else if (input.batchId) {
    recipientWhere.batchId = input.batchId;
  } else if (input.programId) {
    recipientWhere.batch = { programId: input.programId };
  }

  const recipients = await prisma.user.findMany({
    where: recipientWhere,
    select: { id: true },
  });

  if (recipients.length === 0) {
    throw ApiError.badRequest("No notification recipients found");
  }

  return prisma.notification.create({
    data: {
      organizationId: input.organizationId,
      title: input.title,
      body: input.body,
      channel: input.channel ?? NotificationChannel.PUSH,
      recipients: {
        createMany: {
          data: recipients.map((recipient) => ({ userId: recipient.id })),
          skipDuplicates: true,
        },
      },
    },
    include: { recipients: true },
  });
}

export function listMyNotifications(input: {
  organizationId?: string | null;
  userId: string;
  unreadOnly?: boolean;
  limit?: number;
}) {
  return prisma.notification.findMany({
    where: {
      organizationId: input.organizationId || null,
      recipients: {
        some: {
          userId: input.userId,
          ...(input.unreadOnly ? { isRead: false } : {}),
        },
      },
    },
    take: Math.min(100, Math.max(1, input.limit ?? 30)),
    orderBy: { createdAt: "desc" },
    include: {
      recipients: {
        where: { userId: input.userId },
        select: { id: true, isRead: true, readAt: true },
      },
    },
  });
}

export async function markNotificationRead(input: {
  notificationId: string;
  userId: string;
}) {
  const result = await prisma.notificationRecipient.updateMany({
    where: { notificationId: input.notificationId, userId: input.userId },
    data: { isRead: true, readAt: new Date() },
  });

  if (result.count === 0) {
    throw ApiError.notFound("Notification not found");
  }

  return prisma.notificationRecipient.findFirst({
    where: { notificationId: input.notificationId, userId: input.userId },
    include: { notification: true },
  });
}

export function createSupportTicket(input: {
  organizationId: string;
  actor: Actor;
  subject: string;
  description: string;
  priority?: TicketPriority;
}) {
  return prisma.supportTicket.create({
    data: {
      organizationId: input.organizationId,
      raisedBy: input.actor.id,
      subject: input.subject,
      description: input.description,
      priority: input.priority ?? TicketPriority.MEDIUM,
    },
    include: {
      raiser: { select: { id: true, name: true, role: true } },
      assignee: { select: { id: true, name: true, role: true } },
    },
  });
}

export function listSupportTickets(input: {
  organizationId: string;
  actor: Actor;
  status?: TicketStatus;
  assignedTo?: string;
  raisedBy?: string;
}) {
  return prisma.supportTicket.findMany({
    where: {
      organizationId: input.organizationId,
      status: input.status,
      assignedTo: input.assignedTo,
      raisedBy: isOrgManager(input.actor) ? input.raisedBy : undefined,
      ...(!isOrgManager(input.actor)
        ? {
            OR: [{ raisedBy: input.actor.id }, { assignedTo: input.actor.id }],
          }
        : {}),
    },
    orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
    include: {
      raiser: { select: { id: true, name: true, email: true, role: true } },
      assignee: { select: { id: true, name: true, email: true, role: true } },
      _count: { select: { responses: true } },
    },
  });
}

export async function getSupportTicket(input: {
  organizationId: string;
  actor: Actor;
  ticketId: string;
}) {
  const ticket = await prisma.supportTicket.findFirst({
    where: {
      id: input.ticketId,
      organizationId: input.organizationId,
    },
    include: {
      raiser: { select: { id: true, name: true, email: true, role: true } },
      assignee: { select: { id: true, name: true, email: true, role: true } },
      responses: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { id: true, name: true, role: true } } },
      },
    },
  });

  if (!ticket) {
    throw ApiError.notFound("Support ticket not found");
  }

  if (
    isOrgManager(input.actor) ||
    ticket.raisedBy === input.actor.id ||
    ticket.assignedTo === input.actor.id
  ) {
    return ticket;
  }

  throw ApiError.forbidden();
}

export async function updateSupportTicket(input: {
  organizationId: string;
  actor: Actor;
  ticketId: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  assignedTo?: string | null;
}) {
  const ticket = await getSupportTicket(input);

  if (!isOrgManager(input.actor) && ticket.assignedTo !== input.actor.id) {
    throw ApiError.forbidden("Only admins or assigned staff can update tickets");
  }

  return prisma.supportTicket.update({
    where: { id: input.ticketId },
    data: {
      status: input.status,
      priority: input.priority,
      assignedTo: input.assignedTo,
      resolvedAt:
        input.status === TicketStatus.RESOLVED || input.status === TicketStatus.CLOSED
          ? new Date()
          : undefined,
    },
    include: {
      raiser: { select: { id: true, name: true, role: true } },
      assignee: { select: { id: true, name: true, role: true } },
    },
  });
}

export async function addTicketResponse(input: {
  organizationId: string;
  actor: Actor;
  ticketId: string;
  message: string;
}) {
  await getSupportTicket(input);

  return prisma.ticketResponse.create({
    data: {
      ticketId: input.ticketId,
      authorId: input.actor.id,
      message: input.message,
    },
    include: { author: { select: { id: true, name: true, role: true } } },
  });
}
