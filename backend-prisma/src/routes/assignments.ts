import { Router } from "express";
import { AssignmentStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  createAssignment,
  getAssignment,
  gradeAssignmentSubmission,
  listAssignments,
  listAssignmentSubmissions,
  submitAssignment,
  updateAssignment,
} from "../services/assignment.service.js";

const router = Router();

const assignmentParamsSchema = z.object({
  id: z.string().uuid(),
});

const assignmentStudentParamsSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid(),
});

const assignmentQuerySchema = z.object({
  courseOfferingId: z.string().uuid().optional(),
  status: z.nativeEnum(AssignmentStatus).optional(),
});

const assignmentSchema = z.object({
  courseOfferingId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional(),
  dueDate: z.coerce.date(),
  maxMarks: z.coerce.number().min(1).optional(),
  status: z.nativeEnum(AssignmentStatus).optional(),
  sectionId: z.string().uuid().optional(),
  position: z.coerce.number().int().min(0).optional(),
  isMandatory: z.boolean().optional(),
});

const updateAssignmentSchema = assignmentSchema
  .omit({ courseOfferingId: true, sectionId: true, position: true, isMandatory: true })
  .partial();

const submissionSchema = z
  .object({
    fileUrl: z.string().min(1).optional(),
    textContent: z.string().optional(),
  })
  .refine((value) => value.fileUrl || value.textContent, {
    message: "fileUrl or textContent is required",
  });

const gradeSchema = z.object({
  marksObtained: z.coerce.number().min(0),
  feedback: z.string().optional(),
});

router.get(
  "/assignments",
  authenticate,
  requireOrganization,
  validate({ query: assignmentQuerySchema }),
  async (req, res, next) => {
    try {
      const assignments = await listAssignments({
        organizationId: req.organizationId!,
        actor: req.user!,
        courseOfferingId: req.query.courseOfferingId as string | undefined,
        status: req.query.status as AssignmentStatus | undefined,
      });
      res.json({ status: "success", data: assignments });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/assignments",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ body: assignmentSchema }),
  async (req, res, next) => {
    try {
      const assignment = await createAssignment({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: assignment });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/assignments/:id",
  authenticate,
  requireOrganization,
  validate({ params: assignmentParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const assignment = await getAssignment({
        organizationId: req.organizationId!,
        actor: req.user!,
        assignmentId: id,
      });
      res.json({ status: "success", data: assignment });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/assignments/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: assignmentParamsSchema, body: updateAssignmentSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const assignment = await updateAssignment({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        assignmentId: id,
      });
      res.json({ status: "success", data: assignment });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/assignments/:id/submissions",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ params: assignmentParamsSchema, body: submissionSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const submission = await submitAssignment({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        assignmentId: id,
      });
      res.status(201).json({ status: "success", data: submission });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/assignments/:id/submissions",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: assignmentParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const submissions = await listAssignmentSubmissions({
        organizationId: req.organizationId!,
        actor: req.user!,
        assignmentId: id,
      });
      res.json({ status: "success", data: submissions });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/assignments/:id/submissions/:studentId/grade",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: assignmentStudentParamsSchema, body: gradeSchema }),
  async (req, res, next) => {
    try {
      const { id, studentId } = req.params as { id: string; studentId: string };
      const submission = await gradeAssignmentSubmission({
        organizationId: req.organizationId!,
        actor: req.user!,
        assignmentId: id,
        studentId,
        marksObtained: req.body.marksObtained,
        feedback: req.body.feedback,
      });
      res.json({ status: "success", data: submission });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
