import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import { ApiError } from "../lib/api-error.js";
import {
  addOrganizationDomain,
  createOrganization,
  getOrganization,
  listOrganizations,
  resolveTenant,
  updateOrganizationBranding,
  updateOrganizationStatus,
  deleteOrganization,
  getOrganizationBySlug,
  inspectOrganization,
} from "../services/organization.service.js";

const router = Router();

const createOrganizationSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  website: z.string().url().optional(),
  logoUrl: z.string().url().optional(),
});

router.get(
  "/slug/:slug",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const slug = req.params.slug as string;
      const org = await getOrganizationBySlug(slug);
      if (!org) {
        throw ApiError.notFound("Organization not found");
      }
      res.json({ status: "success", data: org });
    } catch (error) {
      next(error);
    }
  }
);

const organizationParamsSchema = z.object({
  id: z.string().uuid(),
});

const resolveTenantQuerySchema = z.object({
  host: z.string().min(1),
});

const domainSchema = z.object({
  domain: z.string().min(1).transform((value) => value.toLowerCase()),
  isPrimary: z.boolean().optional(),
});

const brandingSchema = z.object({
  portalName: z.string().optional(),
  logoUrl: z.string().url().optional(),
  faviconUrl: z.string().url().optional(),
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  supportEmail: z.string().email().optional(),
  supportPhone: z.string().optional(),
});

const statusSchema = z.object({
  isActive: z.boolean().optional(),
  subscriptionStatus: z.enum(["TRIAL", "ACTIVE", "EXPIRED", "CANCELLED"]).optional(),
});

function assertOrganizationAccess(req: Express.Request, organizationId: string) {
  if (req.user?.role === UserRole.SUPER_ADMIN) {
    return;
  }

  if (req.user?.role === UserRole.ORG_ADMIN && req.organizationId === organizationId) {
    return;
  }

  throw ApiError.forbidden();
}

router.get(
  "/resolve",
  validate({ query: resolveTenantQuerySchema }),
  async (req, res, next) => {
    try {
      res.json({
        status: "success",
        data: await resolveTenant(req.query.host as string),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/", authenticate, requireRole(UserRole.SUPER_ADMIN), async (_req, res, next) => {
  try {
    res.json({ status: "success", data: await listOrganizations() });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ body: createOrganizationSchema }),
  async (req, res, next) => {
    try {
      const organization = await createOrganization(req.body);
      req.auditOrganizationId = organization.id;
      res.status(201).json({ status: "success", data: organization });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/:id/inspect",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: organizationParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      res.json({ status: "success", data: await inspectOrganization(id) });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/:id",
  authenticate,
  validate({ params: organizationParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      res.json({ status: "success", data: await getOrganization(id) });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/:id/domains",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: organizationParamsSchema, body: domainSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const domain = await addOrganizationDomain({
        organizationId: id,
        domain: req.body.domain,
        isPrimary: req.body.isPrimary,
      });
      res.status(201).json({ status: "success", data: domain });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:id/branding",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({ params: organizationParamsSchema, body: brandingSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      assertOrganizationAccess(req, id);

      const branding = await updateOrganizationBranding({
        organizationId: id,
        ...req.body,
      });
      res.json({ status: "success", data: branding });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/:id/status",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: organizationParamsSchema, body: statusSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organization = await updateOrganizationStatus(id, req.body);
      req.auditOrganizationId = organization.id;
      res.json({ status: "success", data: organization });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: organizationParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      req.auditOrganizationId = id;
      await deleteOrganization(id);
      res.json({ status: "success", message: "Organization deleted" });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
