import { Router } from "express";
import { AccountStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  createUser,
  createUsersBulk,
  deactivateUser,
  getUserProfile,
  listUsers,
  updateUser,
} from "../services/user.service.js";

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

const updateUserSchema = createUserSchema
  .partial()
  .extend({
    password: z.string().min(8).optional(),
    status: z.nativeEnum(AccountStatus).optional(),
    batchId: z.string().uuid().nullable().optional(),
  });

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const admissionRecordSchema = z.object({
  registrationNo: z.string().optional(),
  universityEnrollmentNo: z.string().optional(),
  applicationNo: z.string().optional(),
  rollNo: z.string().optional(),
  admissionYear: z.string().optional(),
  academicBatch: z.string().optional(),
  admissionCategory: z.string().optional(),
});

const bulkUserSchema = z.object({
  organizationId: z.string().uuid().optional(),
  defaultPassword: z.string().min(8).optional(),
  users: z
    .array(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
        password: z.string().min(8).optional(),
        role: z.nativeEnum(UserRole).optional(),
        phone: z.string().optional(),
        enrollmentNo: z.string().optional(),
        batchId: z.string().uuid().optional(),
        designation: z.string().optional(),
        department: z.string().optional(),
        admissionRecord: admissionRecordSchema.optional(),
      })
    )
    .min(1)
    .max(500),
});

const listUsersQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(AccountStatus).optional(),
  batchId: z.string().uuid().optional(),
  unassigned: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((v) => v === true || v === "true"),
  search: z.string().optional(),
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
      const result = await listUsers({
        organizationId: req.organizationId,
        role: req.query.role as UserRole | undefined,
        status: req.query.status as AccountStatus | undefined,
        batchId: req.query.batchId as string | undefined,
        unassigned: req.query.unassigned as boolean | undefined,
        search: req.query.search as string | undefined,
        page: req.query.page as number | undefined,
        limit: req.query.limit as number | undefined,
      });

      // Keep array shape for older clients; FE normalizer also handles { users, pagination }
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/profile", authenticate, async (req, res, next) => {
  try {
    const user = await getUserProfile(req.user!.id);
    res.json({ status: "success", data: user });
  } catch (error) {
    next(error);
  }
});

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

router.post(
  "/bulk",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({ body: bulkUserSchema }),
  async (req, res, next) => {
    try {
      const organizationId =
        req.user?.role === UserRole.SUPER_ADMIN ? req.body.organizationId : req.organizationId;

      const result = await createUsersBulk({
        organizationId,
        defaultPassword: req.body.defaultPassword,
        users: req.body.users,
      });
      res.status(201).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({ params: idParamsSchema, body: updateUserSchema }),
  async (req, res, next) => {
    try {
      const user = await updateUser({
        id: (req.params as { id: string }).id,
        actorRole: req.user!.role,
        actorOrganizationId: req.organizationId,
        data: req.body,
      });
      res.json({ status: "success", data: user });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const user = await deactivateUser({
        id: (req.params as { id: string }).id,
        actorRole: req.user!.role,
        actorOrganizationId: req.organizationId,
      });
      res.json({ status: "success", data: user });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
