import { Router } from "express";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import {
  createPublicProgram,
  listAdminPrograms,
  listPublicPrograms,
  updatePublicProgram,
} from "../services/public-program.service.js";

const router = Router();

const programSchema = z.object({
  slug: z.string().min(1).max(120),
  title: z.string().min(1).max(180),
  shortDesc: z.string().max(400).nullable().optional(),
  description: z.string().max(3000).nullable().optional(),
  icon: z.string().min(1).max(60).optional(),
  duration: z.string().max(80).nullable().optional(),
  projects: z.string().max(120).nullable().optional(),
  skills: z.array(z.string().min(1).max(50)).max(30).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  category: z.enum(["skill", "professional"]).optional(),
  thumbnailUrl: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
  startingPrice: z.coerce.number().int().min(0).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

const paramsSchema = z.object({
  id: z.string().uuid(),
});

router.get("/public/programs", async (_req, res, next) => {
  try {
    res.json({ status: "success", data: await listPublicPrograms() });
  } catch (error) {
    next(error);
  }
});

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

export default router;
