import { Router } from "express";
import { AccountStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import { createUser, listUsers } from "../services/user.service.js";

const router = Router();

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.nativeEnum(UserRole).optional(),
  organizationId: z.string().uuid().optional(),
  phone: z.string().optional(),
  enrollmentNo: z.string().optional(),
  batchId: z.string().uuid().optional(),
  designation: z.string().optional(),
  department: z.string().optional(),
});

const listUsersQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(AccountStatus).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

router.get(
  "/",
  authenticate,
  requireOrganization,
  validate({ query: listUsersQuerySchema }),
  async (req, res, next) => {
    try {
      const users = await listUsers({
        organizationId: req.organizationId,
        role: req.query.role as UserRole | undefined,
        status: req.query.status as AccountStatus | undefined,
        page: req.query.page as number | undefined,
        limit: req.query.limit as number | undefined,
      });

      res.json({ status: "success", data: users });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({ body: createUserSchema }),
  async (req, res, next) => {
    try {
      const organizationId =
        req.user?.role === UserRole.SUPER_ADMIN ? req.body.organizationId : req.organizationId;

      const user = await createUser({ ...req.body, organizationId });
      res.status(201).json({ status: "success", data: user });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
