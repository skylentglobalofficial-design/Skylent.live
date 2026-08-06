import { Router } from "express";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import {
  createPublicProgram,
  deletePublicProgram,
  getMyEnrolledProgramForLearning,
  getPublicProgramBySlug,
  listMyPublicProgramEnrollments,
  listAdminPrograms,
  listPublicPrograms,
  purchasePublicProgram,
  updatePublicProgram,
} from "../services/public-program.service.js";

const router = Router();

/** Optional URL-ish field — allow empty / null / any string while typing (auto-save). */
const optionalUrlString = z
  .union([z.string().max(2000), z.literal(""), z.null()])
  .optional();

const optionalDateString = z
  .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()])
  .optional();

const optionalInteger = (min: number, max: number) =>
  z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().int().min(min).max(max).optional()
  );

const curriculumLinkSchema = z.object({
  label: z.string().max(120).optional(),
  url: z.string().min(1).max(2000),
});

const curriculumLessonSchema = z.union([
  // Legacy: plain string titles
  z.string().trim().min(1).max(300),
  z.object({
    title: z.string().trim().min(1).max(300),
    description: z.string().max(5000).optional(),
    videoUrl: optionalUrlString,
    resourceUrl: optionalUrlString,
    duration: z.string().max(80).optional(),
    links: z.array(curriculumLinkSchema).max(20).optional(),
  }),
]);

const curriculumQuestionSchema = z.object({
  prompt: z.string().trim().min(1).max(1000),
  options: z.array(z.string().min(1).max(300)).max(10).optional(),
  correctAnswer: z.string().max(300).optional(),
});

const curriculumModuleSchema = z.object({
  title: z.string().trim().min(1).max(200),
  lessons: z.array(curriculumLessonSchema).max(50).default([]),
  /** module | assignment | quiz — optional, for admin course builder */
  kind: z.enum(["module", "assignment", "quiz"]).optional(),
  description: z.string().max(5000).optional(),
  instructions: z.string().max(8000).optional(),
  resourceUrl: optionalUrlString,
  videoUrl: optionalUrlString,
  duration: z.string().max(80).optional(),
  dueDate: optionalDateString,
  timeLimit: optionalInteger(1, 1440),
  passingScore: optionalInteger(0, 100),
  maxAttempts: optionalInteger(1, 100),
  maxMarks: z.coerce.number().int().min(0).max(10000).optional(),
  links: z.array(curriculumLinkSchema).max(20).optional(),
  questions: z.array(curriculumQuestionSchema).max(50).optional(),
});

const certificateSchema = z
  .object({
    title: z.string().max(200).optional(),
    description: z.string().max(2000).optional(),
    highlights: z.array(z.string().min(1).max(300)).max(20).optional(),
    brochureUrl: optionalUrlString,
    templateUrl: optionalUrlString,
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
  slug: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(180),
  shortDesc: z.string().max(400).nullable().optional(),
  description: z.string().max(5000).nullable().optional(),
  icon: z.string().min(1).max(60).optional(),
  duration: z.string().max(80).nullable().optional(),
  projects: z.string().max(120).nullable().optional(),
  skills: z.array(z.string().min(1).max(50)).max(30).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  category: z.enum(["skill", "professional"]).optional(),
  // Not strict .url() — auto-save fires while typing incomplete values like "yayya"
  thumbnailUrl: optionalUrlString,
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
  "/programs/me",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  async (req, res, next) => {
    try {
      res.json({
        status: "success",
        data: await listMyPublicProgramEnrollments(req.user!.id),
      });
    } catch (error) {
      next(error);
    }
  }
);

/** In-dashboard learner player: full curriculum if purchased */
router.get(
  "/programs/:slug/learn",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  validate({ params: slugParamsSchema }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      res.json({
        status: "success",
        data: await getMyEnrolledProgramForLearning(req.user!.id, slug),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/programs/:slug/purchase",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  validate({
    params: slugParamsSchema,
    body: z.object({ planName: z.string().trim().min(1).max(120).optional() }),
  }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      res.status(201).json({
        status: "success",
        data: await purchasePublicProgram({
          slug,
          userId: req.user!.id,
          planName: req.body.planName,
        }),
      });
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
