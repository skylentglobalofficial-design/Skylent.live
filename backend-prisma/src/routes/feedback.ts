import {
  FeedbackAudience,
  FeedbackFormStatus,
  FeedbackQuestionType,
  UserRole,
} from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  createFeedbackForm,
  getFeedbackForm,
  listFeedbackForms,
  listFeedbackResponses,
  submitFeedbackResponse,
  updateFeedbackForm,
} from "../services/feedback.service.js";

const router = Router();

const questionSchema = z.object({
  prompt: z.string().min(1),
  type: z.nativeEnum(FeedbackQuestionType),
  options: z.array(z.string().min(1)).optional(),
  required: z.boolean().optional(),
  maxRating: z.coerce.number().int().min(2).max(10).optional(),
  position: z.coerce.number().int().min(0).optional(),
});

const formSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  audience: z.nativeEnum(FeedbackAudience).optional(),
  targetId: z.string().uuid().optional(),
  courseOfferingId: z.string().uuid().optional(),
  isAnonymous: z.boolean().optional(),
  opensAt: z.coerce.date().optional(),
  closesAt: z.coerce.date().optional(),
  status: z.nativeEnum(FeedbackFormStatus).optional(),
  questions: z.array(questionSchema).min(1).max(100),
});

const updateFormSchema = formSchema
  .omit({ audience: true, targetId: true, courseOfferingId: true, questions: true })
  .partial()
  .extend({
    opensAt: z.coerce.date().nullable().optional(),
    closesAt: z.coerce.date().nullable().optional(),
  });

const formQuerySchema = z.object({
  status: z.nativeEnum(FeedbackFormStatus).optional(),
  courseOfferingId: z.string().uuid().optional(),
});

const formParamsSchema = z.object({
  id: z.string().uuid(),
});

const responseSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        textValue: z.string().optional(),
        values: z.array(z.string()).optional(),
        rating: z.coerce.number().int().min(1).optional(),
      })
    )
    .min(1),
});

router.get(
  "/feedback/forms",
  authenticate,
  requireOrganization,
  validate({ query: formQuerySchema }),
  async (req, res, next) => {
    try {
      const forms = await listFeedbackForms({
        organizationId: req.organizationId!,
        actor: req.user!,
        status: req.query.status as FeedbackFormStatus | undefined,
        courseOfferingId: req.query.courseOfferingId as string | undefined,
      });
      res.json({ status: "success", data: forms });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/feedback/forms",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ body: formSchema }),
  async (req, res, next) => {
    try {
      const form = await createFeedbackForm({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: form });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/feedback/forms/:id",
  authenticate,
  requireOrganization,
  validate({ params: formParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const form = await getFeedbackForm({
        organizationId: req.organizationId!,
        actor: req.user!,
        formId: id,
      });
      res.json({ status: "success", data: form });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/feedback/forms/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: formParamsSchema, body: updateFormSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const form = await updateFeedbackForm({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        formId: id,
      });
      res.json({ status: "success", data: form });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/feedback/forms/:id/responses",
  authenticate,
  requireOrganization,
  validate({ params: formParamsSchema, body: responseSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const response = await submitFeedbackResponse({
        organizationId: req.organizationId!,
        actor: req.user!,
        formId: id,
        answers: req.body.answers,
      });
      res.status(201).json({ status: "success", data: response });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/feedback/forms/:id/responses",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: formParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const responses = await listFeedbackResponses({
        organizationId: req.organizationId!,
        actor: req.user!,
        formId: id,
      });
      res.json({ status: "success", data: responses });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
