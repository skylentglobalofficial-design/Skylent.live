import { Router } from "express";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import {
  createPublicProgram,
  deletePublicProgram,
  getPublicProgramBySlug,
  listAdminPrograms,
  listPublicPrograms,
  updatePublicProgram,
} from "../services/public-program.service.js";

const router = Router();

const curriculumLinkSchema = z.object({
  label: z.string().max(120).optional(),
  url: z.string().min(1).max(2000),
});

const curriculumLessonSchema = z.union([
  // Legacy: plain string titles
  z.string().min(1).max(300),
  z.object({
    title: z.string().min(1).max(300),
    description: z.string().max(5000).optional(),
    videoUrl: z.string().max(2000).optional().or(z.literal("")),
    resourceUrl: z.string().max(2000).optional().or(z.literal("")),
    duration: z.string().max(80).optional(),
    links: z.array(curriculumLinkSchema).max(20).optional(),
  }),
]);

const curriculumModuleSchema = z.object({
  title: z.string().min(1).max(200),
  lessons: z.array(curriculumLessonSchema).max(50).default([]),
  /** module | assignment | quiz — optional, for admin course builder */
  kind: z.enum(["module", "assignment", "quiz"]).optional(),
});

const certificateSchema = z
  .object({
    title: z.string().max(200).optional(),
    description: z.string().max(2000).optional(),
    highlights: z.array(z.string().min(1).max(300)).max(20).optional(),
    brochureUrl: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
    templateUrl: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
  })
  .nullable()
  .optional();

const pricingPlanSchema = z.object({
  planName: z.string().min(1).max(120),
  price: z.coerce.number().int().min(0),
  originalPrice: z.coerce.number().int().min(0).nullable().optional(),
  features: z.array(z.string().min(1).max(200)).max(20).optional(),
  isPopular: z.boolean().optional(),
});

const programSchema = z.object({
  slug: z.string().min(1).max(120),
  title: z.string().min(1).max(180),
  shortDesc: z.string().max(400).nullable().optional(),
  description: z.string().max(5000).nullable().optional(),
  icon: z.string().min(1).max(60).optional(),
  duration: z.string().max(80).nullable().optional(),
  projects: z.string().max(120).nullable().optional(),
  skills: z.array(z.string().min(1).max(50)).max(30).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  category: z.enum(["skill", "professional"]).optional(),
  thumbnailUrl: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
  startingPrice: z.coerce.number().int().min(0).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  curriculum: z.array(curriculumModuleSchema).max(40).nullable().optional(),
  certificate: certificateSchema,
  pricingPlans: z.array(pricingPlanSchema).max(10).nullable().optional(),
  highlights: z.array(z.string().min(1).max(300)).max(30).optional(),
});

const paramsSchema = z.object({
  id: z.string().uuid(),
});

const slugParamsSchema = z.object({
  slug: z.string().min(1).max(120),
});

router.get("/public/programs", async (_req, res, next) => {
  try {
    res.json({ status: "success", data: await listPublicPrograms() });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/public/programs/:slug",
  validate({ params: slugParamsSchema }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      res.json({ status: "success", data: await getPublicProgramBySlug(slug) });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/programs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (_req, res, next) => {
    try {
      res.json({ status: "success", data: await listAdminPrograms() });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/programs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ body: programSchema }),
  async (req, res, next) => {
    try {
      res.status(201).json({ status: "success", data: await createPublicProgram(req.body) });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/admin/programs/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: paramsSchema, body: programSchema.partial() }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      res.json({ status: "success", data: await updatePublicProgram(id, req.body) });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/admin/programs/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: paramsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      res.json({ status: "success", data: await deletePublicProgram(id) });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
