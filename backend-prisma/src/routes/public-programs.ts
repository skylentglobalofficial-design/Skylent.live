import { Router } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { UserRole } from "@prisma/client";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import { createPresignedUploadUrl } from "../lib/storage.js";
import { clientOrigins, jwtSecret } from "../config/env.js";
import { ApiError } from "../lib/api-error.js";
import { createMuxPreviewClip, ingestR2VideoIntoMux } from "../lib/mux.js";
import { randomUUID } from "node:crypto";
import {
  createPublicProgram,
  deletePublicProgram,
  assertMyPaidProgramAccess,
  getMyEnrolledProgramForLearning,
  getPublicProgramBySlug,
  listMyPublicProgramEnrollments,
  listAdminPrograms,
  listPublicPrograms,
  purchasePublicProgram,
  streamMyProgramAsset,
  updatePublicProgram,
  setProgramPreview,
  createStudentAssignmentUpload,
  submitStudentAssignment,
  listMyProgramAssignments,
  listAdminProgramAssignmentSubmissions,
  createAdminAssignmentDownloadUrl,
  gradeProgramQuiz,
} from "../services/public-program.service.js";
import { generateMcqQuiz } from "../services/groq.service.js";

const router = Router();
const PROGRAM_PLAYBACK_COOKIE = "skylent_program_playback";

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
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200),
  lessons: z.array(curriculumLessonSchema).max(50).default([]),
  /** module | assignment | quiz | lab — optional, for admin course builder */
  kind: z.enum(["module", "assignment", "quiz", "lab"]).optional(),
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
  labId: z.string().uuid().optional(),
  labLanguage: z.enum(["PYTHON", "SQL"]).optional(),
  starterCode: z.string().max(100_000).optional(),
  datasetDefinition: z.unknown().optional(),
  visibleChecks: z.unknown().optional(),
  difficulty: z.string().max(40).optional(),
  required: z.boolean().optional(),
  points: z.coerce.number().int().min(0).max(10000).optional(),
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
  showOnCatalog: z.boolean().optional(),
  includedItemIds: z.array(z.string().uuid()).max(40).optional(),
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

const programAssetSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  contentType: z.enum([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip",
    "video/mp4",
    "video/webm",
    "video/ogg",
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/svg+xml",
  ]),
});

const assetStreamParamsSchema = z.object({
  slug: z.string().min(1).max(120),
});

const assetStreamQuerySchema = z.object({
  key: z.string().min(1).max(500),
  token: z.string().min(1).max(4000).optional(),
});

const muxIngestSchema = z.object({
  storageKey: z.string().startsWith("r2://").max(500),
  filename: z.string().trim().min(1).max(180),
});

const previewSchema = z.object({
  videoRef: z.string().startsWith("mux://").max(2000),
  lessonTitle: z.string().trim().min(1).max(300),
});

const quizGenerateSchema = z.object({
  prompt: z.string().trim().min(10).max(4000),
  questionCount: z.coerce.number().int().min(1).max(30),
});

const assignmentUploadSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  contentType: z.enum([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip",
    "image/png",
    "image/jpeg",
    "image/webp",
  ]),
});

const assignmentSubmissionSchema = z.object({
  fileUrl: z.string().startsWith("r2://").max(500),
  note: z.string().max(4000).optional(),
});

const quizAttemptSchema = z.object({
  answers: z.array(z.string().max(300)).max(50),
});

const assignmentModuleParamsSchema = z.object({
  slug: z.string().min(1).max(120),
  moduleId: z.string().uuid(),
});

const adminAssignmentParamsSchema = z.object({
  id: z.string().uuid(),
  moduleId: z.string().uuid(),
});

const adminSubmissionParamsSchema = adminAssignmentParamsSchema.extend({
  submissionId: z.string().uuid(),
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

router.get(
  "/programs/:slug/assignments",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  validate({ params: slugParamsSchema }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      res.json({
        status: "success",
        data: await listMyProgramAssignments(req.user!.id, slug),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/programs/:slug/assignments/:moduleId/submissions/presign",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  validate({ params: assignmentModuleParamsSchema, body: assignmentUploadSchema }),
  async (req, res, next) => {
    try {
      const { slug, moduleId } = req.params as { slug: string; moduleId: string };
      res.json({
        status: "success",
        data: await createStudentAssignmentUpload({
          userId: req.user!.id,
          slug,
          moduleId,
          filename: req.body.filename,
          contentType: req.body.contentType,
        }),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/programs/:slug/assignments/:moduleId/submissions",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  validate({ params: assignmentModuleParamsSchema, body: assignmentSubmissionSchema }),
  async (req, res, next) => {
    try {
      const { slug, moduleId } = req.params as { slug: string; moduleId: string };
      res.status(201).json({
        status: "success",
        data: await submitStudentAssignment({
          userId: req.user!.id,
          slug,
          moduleId,
          fileUrl: req.body.fileUrl,
          note: req.body.note,
        }),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/programs/:slug/quizzes/:moduleId/attempt",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  validate({ params: assignmentModuleParamsSchema, body: quizAttemptSchema }),
  async (req, res, next) => {
    try {
      const { slug, moduleId } = req.params as { slug: string; moduleId: string };
      res.json({
        status: "success",
        data: await gradeProgramQuiz({
          userId: req.user!.id,
          slug,
          moduleId,
          answers: req.body.answers,
        }),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/programs/:slug/playback-session",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT),
  validate({ params: assetStreamParamsSchema }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      await assertMyPaidProgramAccess(req.user!.id, slug);
      const playbackToken = jwt.sign(
        {
          sub: req.user!.id,
          slug,
          purpose: "program_asset",
        },
        jwtSecret,
        { expiresIn: "2h" }
      );

      res.cookie(PROGRAM_PLAYBACK_COOKIE, playbackToken, {
        httpOnly: true,
        sameSite: "none",
        secure: true,
        path: `/api/programs/${slug}/assets/stream`,
        maxAge: 2 * 60 * 60 * 1000,
      });
      res.json({
        status: "success",
        data: { expiresInSeconds: 7200, token: playbackToken },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/programs/:slug/assets/stream",
  validate({ params: assetStreamParamsSchema, query: assetStreamQuerySchema }),
  async (req, res, next) => {
    try {
      const requestOrigin = req.headers.origin;
      if (requestOrigin && !clientOrigins.includes(requestOrigin)) {
        throw ApiError.forbidden("Program assets can only be played from the Skylent platform");
      }
      const { slug } = req.params as { slug: string };
      const { key, token } = req.query as { key: string; token?: string };
      const playbackToken = token || req.cookies?.[PROGRAM_PLAYBACK_COOKIE];
      if (!playbackToken) throw ApiError.unauthorized("Playback session required");

      let playback: { sub?: string; slug?: string; purpose?: string };
      try {
        playback = jwt.verify(playbackToken, jwtSecret) as typeof playback;
      } catch {
        throw ApiError.unauthorized("Playback session expired");
      }
      if (
        !playback.sub ||
        playback.slug !== slug ||
        playback.purpose !== "program_asset"
      ) {
        throw ApiError.forbidden("Invalid playback session");
      }
      const object = await streamMyProgramAsset({
        userId: playback.sub,
        slug,
        key,
        range: req.headers.range,
      });

      res.status(object.ContentRange ? 206 : 200);
      // The SPA and API can use different origins (for example localhost ports).
      // Authentication + paid enrollment still protect the stream itself.
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      res.setHeader("Cache-Control", "private, no-store, max-age=0");
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Content-Disposition", "inline");
      res.setHeader("Content-Type", object.ContentType || "application/octet-stream");
      if (object.ContentLength != null) res.setHeader("Content-Length", String(object.ContentLength));
      if (object.ContentRange) res.setHeader("Content-Range", object.ContentRange);
      if (object.ETag) res.setHeader("ETag", object.ETag);
      if (object.Body && typeof (object.Body as { pipe?: unknown }).pipe === "function") {
        (object.Body as NodeJS.ReadableStream).pipe(res);
        return;
      }
      res.end();
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/programs/:id/assets/presign",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: paramsSchema, body: programAssetSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const safeFilename = req.body.filename
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(-120);
      const result = await createPresignedUploadUrl({
        key: `program-assets/${id}/${randomUUID()}-${safeFilename || "asset"}`,
        contentType: req.body.contentType,
      });

      res.json({
        status: "success",
        data: {
          ...result,
          storageKey: `r2://${result.key}`,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/programs/:id/assets/mux-ingest",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: paramsSchema, body: muxIngestSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      try {
        const result = await ingestR2VideoIntoMux({
          programId: id,
          storageKey: req.body.storageKey,
          filename: req.body.filename,
        });
        res.status(201).json({ status: "success", data: result });
      } catch (error) {
        // Mux quota / ingest failure must not block Super Admin uploads.
        // The private R2 original still plays through the learner stream.
        res.status(201).json({
          status: "success",
          data: {
            videoRef: req.body.storageKey,
            fallback: "r2",
            message:
              error instanceof Error
                ? error.message
                : "Secure streaming is unavailable; video file is stored and ready to play.",
          },
        });
      }
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/programs/:id/preview",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: paramsSchema, body: previewSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const clip = await createMuxPreviewClip({
        programId: id,
        videoRef: req.body.videoRef,
        lessonTitle: req.body.lessonTitle,
      });
      await setProgramPreview({
        programId: id,
        lessonTitle: req.body.lessonTitle,
        previewVideoUrl: clip.videoRef,
      });
      res.status(201).json({ status: "success", data: clip });
    } catch (error) { next(error); }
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
      const learning = await getMyEnrolledProgramForLearning(req.user!.id, slug);
      res.json({
        status: "success",
        data: {
          ...learning,
          assignments: await listMyProgramAssignments(req.user!.id, slug),
        },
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
  "/admin/programs/:id/quiz/generate",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: paramsSchema, body: quizGenerateSchema }),
  async (req, res, next) => {
    try {
      const questions = await generateMcqQuiz({
        prompt: req.body.prompt,
        questionCount: req.body.questionCount,
      });
      res.json({ status: "success", data: { questions } });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/programs/:id/assignments/:moduleId/submissions",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: adminAssignmentParamsSchema }),
  async (req, res, next) => {
    try {
      const { id, moduleId } = req.params as { id: string; moduleId: string };
      res.json({
        status: "success",
        data: await listAdminProgramAssignmentSubmissions({
          programId: id,
          moduleId,
        }),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/programs/:id/assignments/:moduleId/submissions/:submissionId/download",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: adminSubmissionParamsSchema }),
  async (req, res, next) => {
    try {
      const { id, moduleId, submissionId } = req.params as {
        id: string;
        moduleId: string;
        submissionId: string;
      };
      const url = await createAdminAssignmentDownloadUrl({
        programId: id,
        moduleId,
        submissionId,
      });
      res.json({ status: "success", data: { url } });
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
