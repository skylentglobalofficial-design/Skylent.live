import { Router } from "express";
import {
  AssessmentComponentType,
  ExamKind,
  ExamStatus,
  QuestionType,
  ResultDeclarationScope,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  createAssessmentComponent,
  createExamWithQuestions,
  createResultDeclaration,
  getExamAttemptView,
  publishResultDeclaration,
  startExamAttempt,
  submitExamAttempt,
} from "../services/assessment.service.js";

const router = Router();

const questionSchema = z.object({
  questionText: z.string().min(1),
  type: z.nativeEnum(QuestionType).optional(),
  options: z.array(z.string()).default([]),
  correctAnswer: z.string().min(1),
  points: z.coerce.number().int().min(1).default(1),
  orderIndex: z.coerce.number().int().min(0).optional(),
});

const examSchema = z.object({
  courseOfferingId: z.string().uuid(),
  title: z.string().min(1),
  kind: z.nativeEnum(ExamKind).optional(),
  assessmentComponentId: z.string().uuid().optional(),
  duration: z.coerce.number().int().min(1),
  opensAt: z.coerce.date().optional(),
  closesAt: z.coerce.date().optional(),
  dueDate: z.coerce.date(),
  maxAttempts: z.coerce.number().int().min(1).default(1),
  randomizeQuestions: z.boolean().default(false),
  showScoreImmediately: z.boolean().default(false),
  status: z.nativeEnum(ExamStatus).optional(),
  questions: z.array(questionSchema).min(1),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const attemptParamsSchema = z.object({
  id: z.string().uuid(),
  submissionId: z.string().uuid(),
});

const submitAttemptSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string().uuid(),
      answer: z.string(),
    })
  ),
});

const componentSchema = z.object({
  courseOfferingId: z.string().uuid(),
  name: z.string().min(1),
  type: z.nativeEnum(AssessmentComponentType),
  maxMarks: z.coerce.number().min(1),
  weightage: z.coerce.number().min(0).optional(),
});

const resultDeclarationSchema = z.object({
  title: z.string().min(1),
  scope: z.nativeEnum(ResultDeclarationScope),
  courseOfferingId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  semesterId: z.string().uuid().optional(),
  academicYearId: z.string().uuid().optional(),
  componentIds: z.array(z.string().uuid()).min(1),
});

router.post(
  "/exams",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ body: examSchema }),
  async (req, res, next) => {
    try {
      const exam = await createExamWithQuestions({
        ...req.body,
        organizationId: req.organizationId!,
        createdBy: req.user!.id,
      });
      res.status(201).json({ status: "success", data: exam });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/exams/:id/attempts",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const attempt = await startExamAttempt({
        organizationId: req.organizationId!,
        examId: id,
        studentId: req.user!.id,
      });
      res.status(201).json({ status: "success", data: attempt });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/exams/:id/attempts/:submissionId",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ params: attemptParamsSchema }),
  async (req, res, next) => {
    try {
      const { id, submissionId } = req.params as { id: string; submissionId: string };
      const attempt = await getExamAttemptView({
        organizationId: req.organizationId!,
        examId: id,
        submissionId,
        studentId: req.user!.id,
      });
      res.json({ status: "success", data: attempt });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/exams/:id/attempts/:submissionId/submit",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ params: attemptParamsSchema, body: submitAttemptSchema }),
  async (req, res, next) => {
    try {
      const { id, submissionId } = req.params as { id: string; submissionId: string };
      const attempt = await submitExamAttempt({
        organizationId: req.organizationId!,
        examId: id,
        submissionId,
        studentId: req.user!.id,
        answers: req.body.answers,
      });
      res.json({ status: "success", data: attempt });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/assessment-components",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ body: componentSchema }),
  async (req, res, next) => {
    try {
      const component = await createAssessmentComponent({
        ...req.body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: component });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/result-declarations",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: resultDeclarationSchema }),
  async (req, res, next) => {
    try {
      const declaration = await createResultDeclaration({
        ...req.body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: declaration });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/result-declarations/:id/publish",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const declaration = await publishResultDeclaration({
        organizationId: req.organizationId!,
        declarationId: id,
        publishedById: req.user!.id,
      });
      res.json({ status: "success", data: declaration });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
