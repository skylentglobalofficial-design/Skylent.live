import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  linkParentStudent,
  listParentChildren,
  unlinkParentStudent,
} from "../services/parent.service.js";

const router = Router();

const parentParamsSchema = z.object({
  parentId: z.string().uuid(),
});

const linkParamsSchema = z.object({
  parentId: z.string().uuid(),
  studentId: z.string().uuid(),
});

const linkBodySchema = z.object({
  studentId: z.string().uuid(),
});

router.get(
  "/parents/me/children",
  authenticate,
  requireRole(UserRole.PARENT),
  requireOrganization,
  async (req, res, next) => {
    try {
      const children = await listParentChildren({
        organizationId: req.organizationId!,
        actor: req.user!,
        parentId: req.user!.id,
      });
      res.json({ status: "success", data: children });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/parents/:parentId/children",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: parentParamsSchema }),
  async (req, res, next) => {
    try {
      const { parentId } = req.params as { parentId: string };
      const children = await listParentChildren({
        organizationId: req.organizationId!,
        actor: req.user!,
        parentId,
      });
      res.json({ status: "success", data: children });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/parents/:parentId/children",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: parentParamsSchema, body: linkBodySchema }),
  async (req, res, next) => {
    try {
      const { parentId } = req.params as { parentId: string };
      const link = await linkParentStudent({
        organizationId: req.organizationId!,
        actor: req.user!,
        parentId,
        studentId: req.body.studentId,
      });
      res.status(201).json({ status: "success", data: link });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/parents/:parentId/children/:studentId",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: linkParamsSchema }),
  async (req, res, next) => {
    try {
      const { parentId, studentId } = req.params as { parentId: string; studentId: string };
      const link = await unlinkParentStudent({
        organizationId: req.organizationId!,
        actor: req.user!,
        parentId,
        studentId,
      });
      res.json({ status: "success", data: link });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
