import { Router } from "express";
import {
  AssessmentComponentType,
  ExamKind,
  ExamStatus,
  QuestionType,
  ResultDeclarationScope,
  ResultDeclarationStatus,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import { prisma } from "../lib/prisma.js";
import {
  createAssessmentComponent,
  createExamWithQuestions,
  createResultDeclaration,
  getExamAttemptView,
  getStudentScoreReport,
  listResultDeclarations,
  publishResultDeclaration,
  startExamAttempt,
  submitExamAttempt,
  upsertStudentMarks,
} from "../services/assessment.service.js";
import { generateMcqQuiz } from "../services/groq.service.js";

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

const quizGenerateSchema = z.object({
  prompt: z.string().trim().min(10).max(4000),
  questionCount: z.coerce.number().int().min(1).max(30),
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

const componentQuerySchema = z.object({
  courseOfferingId: z.string().uuid().optional(),
});

const markRowsSchema = z.object({
  marks: z
    .array(
      z.object({
        studentId: z.string().uuid(),
        marks: z.coerce.number().min(0).optional(),
        grade: z.string().optional(),
        remarks: z.string().optional(),
      })
    )
    .min(1),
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

const resultDeclarationQuerySchema = z.object({
  courseOfferingId: z.string().uuid().optional(),
  status: z.nativeEnum(ResultDeclarationStatus).optional(),
});

const scoreReportQuerySchema = z.object({
  courseOfferingId: z.string().uuid().optional(),
});

const examInclude = {
  subject: { select: { id: true, name: true, code: true } },
  batch: { select: { id: true, name: true } },
  creator: { select: { id: true, name: true, email: true } },
  questions: { orderBy: { orderIndex: "asc" as const } },
};

router.post(
  "/exams/generate",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ body: quizGenerateSchema }),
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

router.get("/exams", authenticate, requireOrganization, async (req, res, next) => {
  try {
    const exams = await prisma.exam.findMany({
      where: {
        organizationId: req.organizationId!,
        ...(req.user!.role === UserRole.STUDENT
          ? {
              status: ExamStatus.PUBLISHED,
              courseOffering: {
                enrollments: { some: { studentId: req.user!.id } },
              },
            }
          : {}),
        ...(req.user!.role === UserRole.FACULTY
          ? {
              courseOffering: {
                teachingAssignments: { some: { facultyId: req.user!.id } },
              },
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      include: examInclude,
    });

    res.json({ status: "success", data: exams });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/exams/:id",
  authenticate,
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const exam = await prisma.exam.findFirst({
        where: {
          id,
          organizationId: req.organizationId!,
          ...(req.user!.role === UserRole.STUDENT
            ? {
                status: ExamStatus.PUBLISHED,
                courseOffering: {
                  enrollments: { some: { studentId: req.user!.id } },
                },
              }
            : {}),
          ...(req.user!.role === UserRole.FACULTY
            ? {
                courseOffering: {
                  teachingAssignments: { some: { facultyId: req.user!.id } },
                },
              }
            : {}),
        },
        include: examInclude,
      });

      if (!exam) {
        return res.status(404).json({ status: 404, code: "NOT_FOUND", message: "Exam not found" });
      }

      res.json({ status: "success", data: exam });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/exams/:id/status",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const existing = await prisma.exam.findFirst({
        where: {
          id,
          organizationId: req.organizationId!,
          ...(req.user!.role === UserRole.FACULTY
            ? { courseOffering: { teachingAssignments: { some: { facultyId: req.user!.id } } } }
            : {}),
        },
      });

      if (!existing) {
        return res.status(404).json({ status: 404, code: "NOT_FOUND", message: "Exam not found" });
      }

      const exam = await prisma.exam.update({
        where: { id },
        data: {
          status:
            existing.status === ExamStatus.PUBLISHED ? ExamStatus.DRAFT : ExamStatus.PUBLISHED,
        },
        include: examInclude,
      });

      res.json({ status: "success", data: exam });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/exams/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: idParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const existing = await prisma.exam.findFirst({
        where: {
          id,
          organizationId: req.organizationId!,
          ...(req.user!.role === UserRole.FACULTY
            ? { courseOffering: { teachingAssignments: { some: { facultyId: req.user!.id } } } }
            : {}),
        },
      });

      if (!existing) {
        return res.status(404).json({ status: 404, code: "NOT_FOUND", message: "Exam not found" });
      }

      await prisma.exam.delete({ where: { id } });
      res.json({ status: "success", data: { id } });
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

router.get(
  "/assessment-components",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ query: componentQuerySchema }),
  async (req, res, next) => {
    try {
      const components = await prisma.assessmentComponent.findMany({
        where: {
          organizationId: req.organizationId!,
          courseOfferingId: req.query.courseOfferingId as string | undefined,
          ...(req.user!.role === UserRole.FACULTY
            ? {
                courseOffering: {
                  teachingAssignments: { some: { facultyId: req.user!.id } },
                },
              }
            : {}),
        },
        orderBy: { createdAt: "desc" },
        include: {
          courseOffering: { select: { id: true, title: true } },
          marks: {
            include: {
              student: { select: { id: true, name: true, enrollmentNo: true } },
            },
          },
        },
      });

      res.json({ status: "success", data: components });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/assessment-components/:id/marks",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: idParamsSchema, body: markRowsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const marks = await upsertStudentMarks({
        organizationId: req.organizationId!,
        componentId: id,
        actor: req.user!,
        marks: req.body.marks,
      });
      res.json({ status: "success", data: marks });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/result-declarations",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ query: resultDeclarationQuerySchema }),
  async (req, res, next) => {
    try {
      const declarations = await listResultDeclarations({
        organizationId: req.organizationId!,
        courseOfferingId: req.query.courseOfferingId as string | undefined,
        status: req.query.status as ResultDeclarationStatus | undefined,
      });
      res.json({ status: "success", data: declarations });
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

router.get(
  "/score-report/me",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ query: scoreReportQuerySchema }),
  async (req, res, next) => {
    try {
      const report = await getStudentScoreReport({
        organizationId: req.organizationId!,
        studentId: req.user!.id,
        courseOfferingId: req.query.courseOfferingId as string | undefined,
      });
      res.json({ status: "success", data: report });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
