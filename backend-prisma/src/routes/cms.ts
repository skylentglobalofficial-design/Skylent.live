import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  createCmsContent,
  deleteCmsContent,
  listCmsContent,
  listPublishedCmsContent,
  updateCmsContent,
} from "../services/cms.service.js";
import { resolveTenant } from "../services/organization.service.js";
import { ApiError } from "../lib/api-error.js";

const router = Router();

const cmsQuerySchema = z.object({
  type: z.string().optional(),
  isPublished: z.coerce.boolean().optional(),
});

const publicCmsQuerySchema = z.object({
  type: z.string().optional(),
  host: z.string().optional(),
  organizationId: z.string().uuid().optional(),
});

const cmsParamsSchema = z.object({
  id: z.string().uuid(),
});

const cmsSchema = z.object({
  type: z.string().min(1),
  title: z.string().optional(),
  body: z.string().optional(),
  imageUrl: z.string().url().optional(),
  linkUrl: z.string().url().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

const updateCmsSchema = cmsSchema.partial().extend({
  title: z.string().nullable().optional(),
  body: z.string().nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  linkUrl: z.string().url().nullable().optional(),
});

router.get(
  "/cms/public",
  validate({ query: publicCmsQuerySchema }),
  async (req, res, next) => {
    try {
      const organizationId =
        (req.query.organizationId as string | undefined) ??
        (req.query.host
          ? (await resolveTenant(req.query.host as string)).id
          : undefined);

      if (!organizationId) {
        throw ApiError.badRequest("host or organizationId is required");
      }

      const content = await listPublishedCmsContent({
        organizationId,
        type: req.query.type as string | undefined,
      });
      res.json({ status: "success", data: content });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/cms",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ query: cmsQuerySchema }),
  async (req, res, next) => {
    try {
      const content = await listCmsContent({
        organizationId: req.organizationId!,
        type: req.query.type as string | undefined,
        isPublished: req.query.isPublished as boolean | undefined,
      });
      res.json({ status: "success", data: content });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/cms",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: cmsSchema }),
  async (req, res, next) => {
    try {
      const content = await createCmsContent({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: content });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/cms/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: cmsParamsSchema, body: updateCmsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const content = await updateCmsContent({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        id,
      });
      res.json({ status: "success", data: content });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/cms/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: cmsParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const content = await deleteCmsContent({
        organizationId: req.organizationId!,
        actor: req.user!,
        id,
      });
      res.json({ status: "success", data: content });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
