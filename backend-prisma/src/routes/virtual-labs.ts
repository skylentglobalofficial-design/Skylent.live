import { Router } from "express";
import { z } from "zod";
import { UserRole, VirtualLabAttemptStatus, VirtualLabLanguage, VirtualLabStatus } from "@prisma/client";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import {
  createVirtualLab,
  createVirtualLabAttempt,
  getVirtualLabBySlug,
  listAdminVirtualLabs,
  listVirtualLabAttempts,
  listVirtualLabs,
  removeProgramLab,
  updateVirtualLab,
  upsertProgramLab,
} from "../services/virtual-lab.service.js";

const router = Router();
const learnerRoles = [UserRole.OPEN_STUDENT, UserRole.STUDENT];
const idParams = z.object({ id: z.string().uuid() });
const slugParams = z.object({ slug: z.string().min(1).max(120) });
const programLabParams = z.object({ programId: z.string().uuid(), labId: z.string().uuid() });

const attemptSchema = z.object({
  programId: z.string().uuid().optional(),
  sourceCode: z.string().min(1).max(100_000),
  engine: z.string().min(1).max(40).optional(),
  status: z.nativeEnum(VirtualLabAttemptStatus).optional(),
  output: z.string().max(50_000).nullable().optional(),
  error: z.string().max(10_000).nullable().optional(),
  score: z.coerce.number().min(0).max(100).nullable().optional(),
  passed: z.boolean().optional(),
  durationMs: z.coerce.number().int().min(0).max(300_000).nullable().optional(),
  submitted: z.boolean().optional(),
});

const labSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(180),
  description: z.string().max(4000).nullable().optional(),
  language: z.nativeEnum(VirtualLabLanguage),
  instructions: z.string().trim().min(1).max(12000),
  starterCode: z.string().min(1).max(100_000),
  difficulty: z.string().trim().max(40).optional(),
  datasetDefinition: z.unknown().optional(),
  visibleChecks: z.unknown().optional(),
  status: z.nativeEnum(VirtualLabStatus).optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
});

router.get(
  "/virtual-labs",
  authenticate,
  requireRole(...learnerRoles),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await listVirtualLabs(req.user!.id) });
    } catch (error) { next(error); }
  },
);

router.get(
  "/virtual-labs/:slug",
  authenticate,
  requireRole(...learnerRoles),
  validate({ params: slugParams }),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await getVirtualLabBySlug(String(req.params.slug), req.user!.id) });
    } catch (error) { next(error); }
  },
);

router.get(
  "/virtual-labs/:id/attempts",
  authenticate,
  requireRole(...learnerRoles),
  validate({ params: idParams }),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await listVirtualLabAttempts({ userId: req.user!.id, labId: String(req.params.id) }) });
    } catch (error) { next(error); }
  },
);

router.post(
  "/virtual-labs/:id/attempts",
  authenticate,
  requireRole(...learnerRoles),
  validate({ params: idParams, body: attemptSchema }),
  async (req, res, next) => {
    try {
      res.status(201).json({
        status: "success",
        data: await createVirtualLabAttempt({ userId: req.user!.id, labId: String(req.params.id), ...req.body }),
      });
    } catch (error) { next(error); }
  },
);

router.get(
  "/admin/virtual-labs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (_req, res, next) => {
    try { res.json({ status: "success", data: await listAdminVirtualLabs() }); } catch (error) { next(error); }
  },
);

router.post(
  "/admin/virtual-labs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ body: labSchema }),
  async (req, res, next) => {
    try { res.status(201).json({ status: "success", data: await createVirtualLab(req.body) }); } catch (error) { next(error); }
  },
);

router.patch(
  "/admin/virtual-labs/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams, body: labSchema.partial() }),
  async (req, res, next) => {
    try { res.json({ status: "success", data: await updateVirtualLab(String(req.params.id), req.body) }); } catch (error) { next(error); }
  },
);

router.post(
  "/admin/programs/:programId/labs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: z.object({ programId: z.string().uuid() }), body: z.object({ labId: z.string().uuid(), sortOrder: z.coerce.number().int().min(0).optional(), required: z.boolean().optional(), points: z.coerce.number().int().min(0).max(10000).optional() }) }),
  async (req, res, next) => {
    try { res.status(201).json({ status: "success", data: await upsertProgramLab({ programId: String(req.params.programId), ...req.body }) }); } catch (error) { next(error); }
  },
);

router.delete(
  "/admin/programs/:programId/labs/:labId",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: programLabParams }),
  async (req, res, next) => {
    try { res.json({ status: "success", data: await removeProgramLab(String(req.params.programId), String(req.params.labId)) }); } catch (error) { next(error); }
  },
);

export default router;
