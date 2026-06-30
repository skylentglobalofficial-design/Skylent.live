import {
  StudentFeePaymentStatus,
  StudentFeeStatus,
  UserRole,
} from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  assignFeeStructure,
  createFeeStructure,
  listFeeStructures,
  listStudentFees,
  recordStudentFeePayment,
  updateFeeStructure,
} from "../services/student-finance.service.js";

const router = Router();

const feeStructureSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  amount: z.coerce.number().min(0),
  currency: z.string().length(3).optional(),
  dueDate: z.coerce.date(),
  academicYearId: z.string().uuid().optional(),
  semesterId: z.string().uuid().optional(),
  batchId: z.string().uuid().optional(),
  components: z.unknown().optional(),
  isActive: z.boolean().optional(),
});

const updateFeeStructureSchema = feeStructureSchema
  .partial()
  .extend({
    description: z.string().nullable().optional(),
    components: z.unknown().nullable().optional(),
  });

const feeStructureQuerySchema = z.object({
  batchId: z.string().uuid().optional(),
  academicYearId: z.string().uuid().optional(),
  semesterId: z.string().uuid().optional(),
  isActive: z.coerce.boolean().optional(),
});

const feeStructureParamsSchema = z.object({
  id: z.string().uuid(),
});

const assignFeeSchema = z.object({
  studentIds: z.array(z.string().uuid()).optional(),
  batchId: z.string().uuid().optional(),
});

const studentFeeQuerySchema = z.object({
  studentId: z.string().uuid().optional(),
  status: z.nativeEnum(StudentFeeStatus).optional(),
  feeStructureId: z.string().uuid().optional(),
});

const paymentSchema = z.object({
  amount: z.coerce.number().min(0),
  method: z.string().optional(),
  providerRef: z.string().optional(),
  status: z.nativeEnum(StudentFeePaymentStatus).optional(),
  paidAt: z.coerce.date().optional(),
});

router.get(
  "/finance/fee-structures",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ query: feeStructureQuerySchema }),
  async (req, res, next) => {
    try {
      const structures = await listFeeStructures({
        organizationId: req.organizationId!,
        batchId: req.query.batchId as string | undefined,
        academicYearId: req.query.academicYearId as string | undefined,
        semesterId: req.query.semesterId as string | undefined,
        isActive: req.query.isActive as boolean | undefined,
      });
      res.json({ status: "success", data: structures });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/finance/fee-structures",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: feeStructureSchema }),
  async (req, res, next) => {
    try {
      const structure = await createFeeStructure({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: structure });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/finance/fee-structures/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: feeStructureParamsSchema, body: updateFeeStructureSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const structure = await updateFeeStructure({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        id,
      });
      res.json({ status: "success", data: structure });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/finance/fee-structures/:id/assign",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: feeStructureParamsSchema, body: assignFeeSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const assignments = await assignFeeStructure({
        organizationId: req.organizationId!,
        actor: req.user!,
        feeStructureId: id,
        studentIds: req.body.studentIds,
        batchId: req.body.batchId,
      });
      res.status(201).json({ status: "success", data: assignments });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/finance/student-fees",
  authenticate,
  requireOrganization,
  validate({ query: studentFeeQuerySchema }),
  async (req, res, next) => {
    try {
      const fees = await listStudentFees({
        organizationId: req.organizationId!,
        actor: req.user!,
        studentId: req.query.studentId as string | undefined,
        status: req.query.status as StudentFeeStatus | undefined,
        feeStructureId: req.query.feeStructureId as string | undefined,
      });
      res.json({ status: "success", data: fees });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/finance/student-fees/:id/payments",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: feeStructureParamsSchema, body: paymentSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const payment = await recordStudentFeePayment({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        studentFeeId: id,
      });
      res.status(201).json({ status: "success", data: payment });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
