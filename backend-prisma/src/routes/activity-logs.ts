import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import { listActivityLogs } from "../services/activity-log.service.js";

const router = Router();

const activityLogQuerySchema = z.object({
  userId: z.string().uuid().optional(),
  action: z.string().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

router.get(
  "/activity-logs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ query: activityLogQuerySchema }),
  async (req, res, next) => {
    try {
      const logs = await listActivityLogs({
        organizationId: req.organizationId!,
        userId: req.query.userId as string | undefined,
        action: req.query.action as string | undefined,
        startDate: req.query.startDate as Date | undefined,
        endDate: req.query.endDate as Date | undefined,
        page: req.query.page as number | undefined,
        limit: req.query.limit as number | undefined,
      });
      res.json({ status: "success", data: logs });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
