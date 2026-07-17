import { Router } from "express";
import { ContentType, ItemProgressStatus, ItemType, UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  resolveOrgForCourseOffering,
  resolveOrgForItem,
  resolveOrgForVideo,
} from "../lib/learner-org.js";
import {
  createContentSection,
  createResourceItem,
  createTextItem,
  createVideoItem,
  getCourseContent,
  getCourseProgress,
  updateItemProgress,
  updateVideoWatch,
} from "../services/content.service.js";

const router = Router();

const courseParamsSchema = z.object({
  id: z.string().uuid(),
});

const sectionParamsSchema = z.object({
  sectionId: z.string().uuid(),
});

const itemParamsSchema = z.object({
  id: z.string().uuid(),
});

const videoParamsSchema = z.object({
  id: z.string().uuid(),
});

const sectionSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  position: z.coerce.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
});

const textItemSchema = z.object({
  title: z.string().min(1),
  bodyText: z.string().min(1),
  position: z.coerce.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
  isMandatory: z.boolean().optional(),
});

const resourceItemSchema = z.object({
  title: z.string().min(1),
  resourceType: z.enum([ItemType.FILE, ItemType.LINK, ItemType.CONTENT, ItemType.FOLDER]),
  contentType: z.nativeEnum(ContentType).optional(),
  fileUrl: z.string().url().optional(),
  fileSize: z.coerce.number().int().min(0).optional(),
  description: z.string().optional(),
  position: z.coerce.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
  isMandatory: z.boolean().optional(),
});

const videoItemSchema = z.object({
  title: z.string().min(1),
  streamUrl: z.string().url(),
  posterUrl: z.string().url().optional(),
  durationSec: z.coerce.number().int().min(1),
  provider: z.string().optional(),
  providerAssetId: z.string().optional(),
  position: z.coerce.number().int().min(0).optional(),
  isPublished: z.boolean().optional(),
  isMandatory: z.boolean().optional(),
});

const progressSchema = z.object({
  status: z.nativeEnum(ItemProgressStatus),
  score: z.coerce.number().min(0).optional(),
});

const videoWatchSchema = z.object({
  lastPositionSec: z.coerce.number().int().min(0),
  watchedPct: z.coerce.number().min(0).max(100),
});

router.get(
  "/course-offerings/:id/content",
  authenticate,
  validate({ params: courseParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organizationId = await resolveOrgForCourseOffering(req.user!, id);
      const content = await getCourseContent({
        organizationId,
        courseOfferingId: id,
        actor: req.user!,
      });

      res.json({ status: "success", data: content });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/course-offerings/:id/progress",
  authenticate,
  validate({ params: courseParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organizationId = await resolveOrgForCourseOffering(req.user!, id);
      const progress = await getCourseProgress({
        organizationId,
        courseOfferingId: id,
        actor: req.user!,
      });

      res.json({ status: "success", data: progress });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/:id/sections",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: courseParamsSchema, body: sectionSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const section = await createContentSection({
        ...req.body,
        organizationId: req.organizationId!,
        courseOfferingId: id,
        actor: req.user!,
      });

      res.status(201).json({ status: "success", data: section });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/content-sections/:sectionId/items/text",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: sectionParamsSchema, body: textItemSchema }),
  async (req, res, next) => {
    try {
      const { sectionId } = req.params as { sectionId: string };
      const item = await createTextItem({
        ...req.body,
        organizationId: req.organizationId!,
        sectionId,
        actor: req.user!,
      });

      res.status(201).json({ status: "success", data: item });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/content-sections/:sectionId/items/resource",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: sectionParamsSchema, body: resourceItemSchema }),
  async (req, res, next) => {
    try {
      const { sectionId } = req.params as { sectionId: string };
      const item = await createResourceItem({
        ...req.body,
        organizationId: req.organizationId!,
        sectionId,
        actor: req.user!,
      });

      res.status(201).json({ status: "success", data: item });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/content-sections/:sectionId/items/video",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: sectionParamsSchema, body: videoItemSchema }),
  async (req, res, next) => {
    try {
      const { sectionId } = req.params as { sectionId: string };
      const item = await createVideoItem({
        ...req.body,
        organizationId: req.organizationId!,
        sectionId,
        actor: req.user!,
      });

      res.status(201).json({ status: "success", data: item });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/items/:id/progress",
  authenticate,
  requireRole(UserRole.STUDENT, UserRole.OPEN_STUDENT),
  validate({ params: itemParamsSchema, body: progressSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organizationId = await resolveOrgForItem(req.user!, id);
      const progress = await updateItemProgress({
        organizationId,
        itemId: id,
        studentId: req.user!.id,
        status: req.body.status,
        score: req.body.score,
      });

      res.json({ status: "success", data: progress });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/videos/:id/watch",
  authenticate,
  requireRole(UserRole.STUDENT, UserRole.OPEN_STUDENT),
  validate({ params: videoParamsSchema, body: videoWatchSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organizationId = await resolveOrgForVideo(req.user!, id);
      const watch = await updateVideoWatch({
        organizationId,
        videoId: id,
        studentId: req.user!.id,
        lastPositionSec: req.body.lastPositionSec,
        watchedPct: req.body.watchedPct,
      });

      res.json({ status: "success", data: watch });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
