import { Router } from "express";
import { AttendanceStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  createAttendanceSession,
  getStudentAttendanceSummary,
  listAttendanceSessions,
  lockAttendanceSession,
  markAttendance,
} from "../services/attendance.service.js";

const router = Router();

const listSessionsQuerySchema = z.object({
  courseOfferingId: z.string().uuid().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

const createSessionSchema = z.object({
  courseOfferingId: z.string().uuid(),
  date: z.coerce.date(),
  topic: z.string().optional(),
  teachingAssignmentId: z.string().uuid().optional(),
  timetablePeriodId: z.string().uuid().optional(),
});

const sessionParamsSchema = z.object({
  id: z.string().uuid(),
});

const markAttendanceSchema = z.object({
  records: z
    .array(
      z.object({
        studentId: z.string().uuid(),
        status: z.nativeEnum(AttendanceStatus),
        remarks: z.string().optional(),
      })
    )
    .min(1),
});

const summaryQuerySchema = z.object({
  courseOfferingId: z.string().uuid().optional(),
});

router.get(
  "/attendance/sessions",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ query: listSessionsQuerySchema }),
  async (req, res, next) => {
    try {
      const sessions = await listAttendanceSessions({
        organizationId: req.organizationId!,
        actor: req.user!,
        courseOfferingId: req.query.courseOfferingId as string | undefined,
        startDate: req.query.startDate as Date | undefined,
        endDate: req.query.endDate as Date | undefined,
      });
      res.json({ status: "success", data: sessions });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/attendance/sessions",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ body: createSessionSchema }),
  async (req, res, next) => {
    try {
      const session = await createAttendanceSession({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: session });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/attendance/sessions/:id/records",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: sessionParamsSchema, body: markAttendanceSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const records = await markAttendance({
        organizationId: req.organizationId!,
        sessionId: id,
        actor: req.user!,
        records: req.body.records,
      });
      res.json({ status: "success", data: records });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/attendance/sessions/:id/lock",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: sessionParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const session = await lockAttendanceSession({
        organizationId: req.organizationId!,
        sessionId: id,
        actor: req.user!,
      });
      res.json({ status: "success", data: session });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/attendance/me",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ query: summaryQuerySchema }),
  async (req, res, next) => {
    try {
      const summary = await getStudentAttendanceSummary({
        organizationId: req.organizationId!,
        studentId: req.user!.id,
        courseOfferingId: req.query.courseOfferingId as string | undefined,
      });
      res.json({ status: "success", data: summary });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
