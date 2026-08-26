import { Router } from "express";
import multer from "multer";
import { createReadStream } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { UserRole, WalletEarnKind, WalletRewardKey, WalletReviewStatus } from "@prisma/client";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import { ApiError } from "../lib/api-error.js";
import {
  adminCreateMentorSlot,
  adminListMentorSlots,
  adminUpdateMentorSlot,
  bookMentorSlot,
  getEbook,
  getPromptSheet,
  getResumeProfile,
  getResumeReviewFile,
  getWalletDashboard,
  listEarnClaims,
  listOpenMentorSlots,
  listResumeReviews,
  redeemReward,
  reviewEarnClaim,
  reviewResumeRequest,
  saveResumeProfile,
  saveResumeReviewFile,
  submitEarnClaim,
} from "../services/wallet-rewards.service.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2.5 * 1024 * 1024 },
});

const learner = [UserRole.OPEN_STUDENT, UserRole.STUDENT, UserRole.SUPER_ADMIN] as const;

const rewardKeySchema = z.object({
  rewardKey: z.nativeEnum(WalletRewardKey),
});

const claimSchema = z.object({
  kind: z.nativeEnum(WalletEarnKind),
  proofUrl: z.string().min(8).max(500).optional(),
  note: z.string().max(500).optional(),
});

const reviewClaimSchema = z.object({
  approve: z.boolean(),
  reviewNote: z.string().max(1000).optional(),
});

const resumeReviewActionSchema = z.object({
  status: z.enum(["IN_REVIEW", "COMPLETED", "REJECTED"]),
  expertNote: z.string().max(4000).optional(),
});

const mentorSlotSchema = z.object({
  startsAt: z.string().datetime(),
  meetingUrl: z.string().url(),
  durationMinutes: z.number().int().min(15).max(120).optional(),
});

const idParams = z.object({ id: z.string().uuid() });

router.get(
  "/me",
  authenticate,
  requireRole(...learner),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await getWalletDashboard(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/redeem",
  authenticate,
  requireRole(...learner),
  validate({ body: rewardKeySchema }),
  async (req, res, next) => {
    try {
      const data = await redeemReward(req.user!.id, req.body.rewardKey);
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/claims",
  authenticate,
  requireRole(...learner),
  validate({ body: claimSchema }),
  async (req, res, next) => {
    try {
      const data = await submitEarnClaim({
        userId: req.user!.id,
        kind: req.body.kind,
        proofUrl: req.body.proofUrl,
        note: req.body.note,
      });
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/resume-review",
  authenticate,
  requireRole(...learner),
  upload.single("file"),
  async (req, res, next) => {
    try {
      const file = req.file;
      if (!file) throw ApiError.badRequest("Upload a PDF or Word resume");
      const name = file.originalname.toLowerCase();
      const allowedType = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/octet-stream",
      ].includes(file.mimetype);
      const allowedName = name.endsWith(".pdf") || name.endsWith(".doc") || name.endsWith(".docx");
      if (!allowedType && !allowedName) {
        throw ApiError.badRequest("Upload a PDF or Word file");
      }
      const data = await saveResumeReviewFile({
        userId: req.user!.id,
        originalName: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
      });
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/ebook",
  authenticate,
  requireRole(...learner),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await getEbook(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/prompts",
  authenticate,
  requireRole(...learner),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await getPromptSheet(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/resume",
  authenticate,
  requireRole(...learner),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await getResumeProfile(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/resume",
  authenticate,
  requireRole(...learner),
  async (req, res, next) => {
    try {
      const data = await saveResumeProfile(req.user!.id, req.body);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/resume/pdf",
  authenticate,
  requireRole(...learner),
  async (req, res, next) => {
    try {
      await getResumeProfile(req.user!.id);
      const { buildResumePdf } = await import("../lib/resume-pdf.js");
      const bytes = await buildResumePdf(req.body || {});
      const filename = `${String(req.body?.name || "resume")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "resume"}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(Buffer.from(bytes));
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/mentor-slots",
  authenticate,
  requireRole(...learner),
  async (req, res, next) => {
    try {
      res.json({ status: "success", data: await listOpenMentorSlots(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/mentor-slots/:id/book",
  authenticate,
  requireRole(...learner),
  validate({ params: idParams }),
  async (req, res, next) => {
    try {
      const data = await bookMentorSlot(req.user!.id, req.params.id as string);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/claims",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const status = req.query.status as WalletReviewStatus | undefined;
      res.json({ status: "success", data: await listEarnClaims(status) });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/claims/:id/review",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams, body: reviewClaimSchema }),
  async (req, res, next) => {
    try {
      const data = await reviewEarnClaim({
        claimId: req.params.id as string,
        reviewerId: req.user!.id,
        approve: req.body.approve,
        reviewNote: req.body.reviewNote,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/resume-reviews",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const status = req.query.status as WalletReviewStatus | undefined;
      res.json({ status: "success", data: await listResumeReviews(status) });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/resume-reviews/:id/file",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams }),
  async (req, res, next) => {
    try {
      const row = await getResumeReviewFile({
        requestId: req.params.id as string,
        actorId: req.user!.id,
        isAdmin: true,
      });
      res.setHeader("Content-Type", row.mimeType || "application/pdf");
      res.setHeader("Content-Disposition", `inline; filename="${row.fileName}"`);
      if (row.fileBytes) {
        res.send(Buffer.from(row.fileBytes));
        return;
      }
      const abs = path.join(process.cwd(), row.storedPath);
      createReadStream(abs).on("error", next).pipe(res);
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/resume-reviews/:id/review",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams, body: resumeReviewActionSchema }),
  async (req, res, next) => {
    try {
      const data = await reviewResumeRequest({
        requestId: req.params.id as string,
        reviewerId: req.user!.id,
        status: req.body.status,
        expertNote: req.body.expertNote,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/mentor-slots",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (_req, res, next) => {
    try {
      res.json({ status: "success", data: await adminListMentorSlots() });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/mentor-slots",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ body: mentorSlotSchema }),
  async (req, res, next) => {
    try {
      const data = await adminCreateMentorSlot({
        startsAt: new Date(req.body.startsAt),
        meetingUrl: req.body.meetingUrl,
        durationMinutes: req.body.durationMinutes,
      });
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/admin/mentor-slots/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams }),
  async (req, res, next) => {
    try {
      const data = await adminUpdateMentorSlot(req.params.id as string, {
        startsAt: req.body.startsAt ? new Date(req.body.startsAt) : undefined,
        meetingUrl: req.body.meetingUrl,
        isPublished: req.body.isPublished,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
