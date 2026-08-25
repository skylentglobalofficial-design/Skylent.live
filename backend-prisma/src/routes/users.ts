import { Router } from "express";
import { AccountStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  createUser,
  createUsersBulk,
  deactivateUser,
  getUserProfile,
  listUsers,
  updateUser,
} from "../services/user.service.js";
import {
  getUserFeatureAccess,
  setUserFeatureAccess,
} from "../services/feature-grant.service.js";
import { ORG_FEATURES } from "../lib/features.js";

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
  organizationId: z.string().uuid().optional(),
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
  requireRole(
    UserRole.SUPER_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.FACULTY,
    UserRole.STUDENT,
    UserRole.PARENT,
    UserRole.OPEN_STUDENT
  ),
  validate({ query: listUsersQuerySchema }),
  async (req, res, next) => {
    try {
      const isSuperAdmin = req.user?.role === UserRole.SUPER_ADMIN;
      const queryOrgId = req.query.organizationId as string | undefined;

      // Super admin: must pass organizationId to scope tenant users.
      // Org users: always scoped to their own organization.
      if (!isSuperAdmin && !req.organizationId) {
        throw ApiError.forbidden("User is not associated with an organization");
      }
      if (isSuperAdmin && !queryOrgId) {
        throw ApiError.badRequest("organizationId is required for platform admin user listing");
      }

      const organizationId = isSuperAdmin ? queryOrgId : req.organizationId;
      const queryStatus = req.query.status as AccountStatus | undefined;
      // Super admin tenant view: all statuses unless filtered.
      // Org-scoped UIs: default to ACTIVE when status not provided.
      const status = isSuperAdmin
        ? queryStatus
        : queryStatus ?? AccountStatus.ACTIVE;

      const result = await listUsers({
        organizationId,
        role: req.query.role as UserRole | undefined,
        status,
        batchId: req.query.batchId as string | undefined,
        unassigned: req.query.unassigned as boolean | undefined,
        search: req.query.search as string | undefined,
        page: req.query.page as number | undefined,
        limit: req.query.limit as number | undefined,
      });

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

router.post("/change-password", authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw ApiError.badRequest("Current password and new password are required");
    }

    if (newPassword.length < 8) {
      throw ApiError.badRequest("New password must be at least 8 characters");
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { password: true },
    });

    if (!user || !user.password) {
      throw ApiError.badRequest("Cannot change password for this account");
    }

    const bcrypt = await import("bcryptjs");
    const valid = await bcrypt.compare(currentPassword, user.password);

    if (!valid) {
      throw ApiError.unauthorized("Current password is incorrect");
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { password: newHash },
    });

    res.json({ status: "success", data: { message: "Password changed successfully" } });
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
      req.auditOrganizationId = organizationId ?? null;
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
      // Tenant role assignment: only SUPER_ADMIN may set SUPER_ADMIN.
      if (
        req.body.role === UserRole.SUPER_ADMIN &&
        req.user?.role !== UserRole.SUPER_ADMIN
      ) {
        throw ApiError.forbidden("Cannot assign super admin role");
      }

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

/** Dedicated role assignment endpoint for platform / org admins */
router.patch(
  "/:id/role",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({
    params: idParamsSchema,
    body: z.object({
      role: z.nativeEnum(UserRole),
    }),
  }),
  async (req, res, next) => {
    try {
      const nextRole = req.body.role as UserRole;
      if (nextRole === UserRole.SUPER_ADMIN && req.user?.role !== UserRole.SUPER_ADMIN) {
        throw ApiError.forbidden("Cannot assign super admin role");
      }

      const user = await updateUser({
        id: (req.params as { id: string }).id,
        actorRole: req.user!.role,
        actorOrganizationId: req.organizationId,
        data: { role: nextRole },
      });
      req.auditOrganizationId = user.organizationId ?? null;
      res.json({ status: "success", data: user });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/features/catalog",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  (_req, res) => {
    res.json({ status: "success", data: ORG_FEATURES });
  }
);

router.get(
  "/:id/features",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      res.json({
        status: "success",
        data: await getUserFeatureAccess(id),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:id/features",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({
    params: idParamsSchema,
    body: z.object({
      fullAccess: z.boolean(),
      features: z.array(z.string()).max(40),
    }),
  }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const access = await setUserFeatureAccess({
        userId: id,
        actorId: req.user!.id,
        fullAccess: req.body.fullAccess,
        features: req.body.features,
      });
      res.json({ status: "success", data: access });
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
