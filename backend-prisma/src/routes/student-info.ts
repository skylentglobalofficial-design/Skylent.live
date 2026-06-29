import { Router } from "express";
import { StudentDocumentType, UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  addStudentDocument,
  getStudentInformation,
  listStudentDocuments,
  updateAdmissionRecord,
  updateStudentBankDetail,
  updateStudentProfile,
  verifyStudentDocument,
} from "../services/student-info.service.js";

const router = Router();

const studentParamsSchema = z.object({
  studentId: z.string().uuid(),
});

const documentParamsSchema = z.object({
  id: z.string().uuid(),
});

const profileSchema = z.object({
  title: z.string().optional(),
  displayName: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.coerce.date().optional(),
  birthPlace: z.string().optional(),
  birthState: z.string().optional(),
  nationality: z.string().optional(),
  religion: z.string().optional(),
  caste: z.string().optional(),
  category: z.string().optional(),
  bloodGroup: z.string().optional(),
  alternateEmail: z.string().email().optional(),
  alternatePhone: z.string().optional(),
  whatsappPhone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
});

const admissionSchema = z.object({
  registrationNo: z.string().optional(),
  universityEnrollmentNo: z.string().optional(),
  applicationNo: z.string().optional(),
  rollNo: z.string().optional(),
  admissionYear: z.string().optional(),
  academicBatch: z.string().optional(),
  admissionCategory: z.string().optional(),
});

const bankSchema = z.object({
  accountHolder: z.string().optional(),
  bankName: z.string().optional(),
  accountNo: z.string().optional(),
  ifscCode: z.string().optional(),
  branchName: z.string().optional(),
});

const documentSchema = z.object({
  type: z.nativeEnum(StudentDocumentType),
  title: z.string().min(1),
  fileUrl: z.string().url(),
});

router.get(
  "/students/me/information",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  async (req, res, next) => {
    try {
      const information = await getStudentInformation({
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId: req.user!.id,
      });
      res.json({ status: "success", data: information });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/students/:studentId/information",
  authenticate,
  requireOrganization,
  validate({ params: studentParamsSchema }),
  async (req, res, next) => {
    try {
      const { studentId } = req.params as { studentId: string };
      const information = await getStudentInformation({
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId,
      });
      res.json({ status: "success", data: information });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/students/:studentId/profile",
  authenticate,
  requireOrganization,
  validate({ params: studentParamsSchema, body: profileSchema }),
  async (req, res, next) => {
    try {
      const { studentId } = req.params as { studentId: string };
      const profile = await updateStudentProfile({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId,
      });
      res.json({ status: "success", data: profile });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/students/:studentId/admission",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: studentParamsSchema, body: admissionSchema }),
  async (req, res, next) => {
    try {
      const { studentId } = req.params as { studentId: string };
      const admission = await updateAdmissionRecord({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId,
      });
      res.json({ status: "success", data: admission });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/students/:studentId/bank",
  authenticate,
  requireOrganization,
  validate({ params: studentParamsSchema, body: bankSchema }),
  async (req, res, next) => {
    try {
      const { studentId } = req.params as { studentId: string };
      const bank = await updateStudentBankDetail({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId,
      });
      res.json({ status: "success", data: bank });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/students/:studentId/documents",
  authenticate,
  requireOrganization,
  validate({ params: studentParamsSchema }),
  async (req, res, next) => {
    try {
      const { studentId } = req.params as { studentId: string };
      const documents = await listStudentDocuments({
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId,
      });
      res.json({ status: "success", data: documents });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/students/:studentId/documents",
  authenticate,
  requireOrganization,
  validate({ params: studentParamsSchema, body: documentSchema }),
  async (req, res, next) => {
    try {
      const { studentId } = req.params as { studentId: string };
      const document = await addStudentDocument({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId,
      });
      res.status(201).json({ status: "success", data: document });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/students/documents/:id/verify",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: documentParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const document = await verifyStudentDocument({
        organizationId: req.organizationId!,
        actor: req.user!,
        documentId: id,
      });
      res.json({ status: "success", data: document });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
