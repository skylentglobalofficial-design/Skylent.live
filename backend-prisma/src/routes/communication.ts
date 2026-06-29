import { Router } from "express";
import {
  AnnouncementAudience,
  NotificationChannel,
  TicketPriority,
  TicketStatus,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  addTicketResponse,
  archiveAnnouncement,
  createAnnouncement,
  createNotification,
  createSupportTicket,
  getSupportTicket,
  listAnnouncementsForAdmin,
  listAnnouncementsForUser,
  listMyNotifications,
  listSupportTickets,
  markNotificationRead,
  updateSupportTicket,
} from "../services/communication.service.js";

const router = Router();

const announcementSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  audience: z.nativeEnum(AnnouncementAudience).optional(),
  targetId: z.string().uuid().optional(),
  isPinned: z.boolean().optional(),
  scheduledAt: z.coerce.date().optional(),
  publishNow: z.boolean().optional(),
});

const announcementQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const manageAnnouncementQuerySchema = z.object({
  includeArchived: z.coerce.boolean().optional(),
  audience: z.nativeEnum(AnnouncementAudience).optional(),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const notificationSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  channel: z.nativeEnum(NotificationChannel).optional(),
  userIds: z.array(z.string().uuid()).optional(),
  role: z.nativeEnum(UserRole).optional(),
  batchId: z.string().uuid().optional(),
  programId: z.string().uuid().optional(),
});

const notificationsQuerySchema = z.object({
  unreadOnly: z.coerce.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const ticketSchema = z.object({
  subject: z.string().min(1),
  description: z.string().min(1),
  priority: z.nativeEnum(TicketPriority).optional(),
});

const ticketQuerySchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  assignedTo: z.string().uuid().optional(),
  raisedBy: z.string().uuid().optional(),
});

const updateTicketSchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  assignedTo: z.string().uuid().nullable().optional(),
});

const ticketResponseSchema = z.object({
  message: z.string().min(1),
});

router.get(
  "/announcements",
  authenticate,
  requireOrganization,
  validate({ query: announcementQuerySchema }),
  async (req, res, next) => {
    try {
      const announcements = await listAnnouncementsForUser({
        organizationId: req.organizationId!,
        actor: req.user!,
        limit: req.query.limit as number | undefined,
      });
      res.json({ status: "success", data: announcements });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/announcements/manage",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ query: manageAnnouncementQuerySchema }),
  async (req, res, next) => {
    try {
      const announcements = await listAnnouncementsForAdmin({
        organizationId: req.organizationId!,
        includeArchived: req.query.includeArchived as boolean | undefined,
        audience: req.query.audience as AnnouncementAudience | undefined,
      });
      res.json({ status: "success", data: announcements });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/announcements",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: announcementSchema }),
  async (req, res, next) => {
    try {
      const announcement = await createAnnouncement({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: announcement });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/announcements/:id/archive",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const announcement = await archiveAnnouncement({
        organizationId: req.organizationId!,
        announcementId: id,
        actor: req.user!,
      });
      res.json({ status: "success", data: announcement });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/notifications",
  authenticate,
  requireOrganization,
  validate({ query: notificationsQuerySchema }),
  async (req, res, next) => {
    try {
      const notifications = await listMyNotifications({
        organizationId: req.organizationId!,
        userId: req.user!.id,
        unreadOnly: req.query.unreadOnly as boolean | undefined,
        limit: req.query.limit as number | undefined,
      });
      res.json({ status: "success", data: notifications });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/notifications",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: notificationSchema }),
  async (req, res, next) => {
    try {
      const notification = await createNotification({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: notification });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/notifications/:id/read",
  authenticate,
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const notification = await markNotificationRead({
        notificationId: id,
        userId: req.user!.id,
      });
      res.json({ status: "success", data: notification });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/support/tickets",
  authenticate,
  requireOrganization,
  validate({ query: ticketQuerySchema }),
  async (req, res, next) => {
    try {
      const tickets = await listSupportTickets({
        organizationId: req.organizationId!,
        actor: req.user!,
        status: req.query.status as TicketStatus | undefined,
        assignedTo: req.query.assignedTo as string | undefined,
        raisedBy: req.query.raisedBy as string | undefined,
      });
      res.json({ status: "success", data: tickets });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/support/tickets",
  authenticate,
  requireOrganization,
  validate({ body: ticketSchema }),
  async (req, res, next) => {
    try {
      const ticket = await createSupportTicket({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: ticket });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/support/tickets/:id",
  authenticate,
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const ticket = await getSupportTicket({
        organizationId: req.organizationId!,
        actor: req.user!,
        ticketId: id,
      });
      res.json({ status: "success", data: ticket });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/support/tickets/:id",
  authenticate,
  requireOrganization,
  validate({ params: idParamsSchema, body: updateTicketSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const ticket = await updateSupportTicket({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        ticketId: id,
      });
      res.json({ status: "success", data: ticket });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/support/tickets/:id/responses",
  authenticate,
  requireOrganization,
  validate({ params: idParamsSchema, body: ticketResponseSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const response = await addTicketResponse({
        organizationId: req.organizationId!,
        actor: req.user!,
        ticketId: id,
        message: req.body.message,
      });
      res.status(201).json({ status: "success", data: response });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
