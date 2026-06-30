import { Router } from "express";
import {
  DayOfWeek,
  ImportJobStatus,
  ImportJobType,
  RoomType,
  TimetableStatus,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  addTimetablePeriod,
  createImportJob,
  createRoom,
  createTimetable,
  importTimetablePeriods,
  listImportJobs,
  listRooms,
  listTimetables,
  publishTimetable,
} from "../services/timetable.service.js";

const router = Router();

const roomSchema = z.object({
  name: z.string().min(1),
  code: z.string().optional(),
  type: z.nativeEnum(RoomType).optional(),
  capacity: z.coerce.number().int().min(1).optional(),
});

const timetableSchema = z.object({
  batchId: z.string().uuid(),
  academicYearId: z.string().uuid(),
  semesterId: z.string().uuid(),
  version: z.coerce.number().int().min(1).optional(),
});

const timetableQuerySchema = z.object({
  batchId: z.string().uuid().optional(),
  semesterId: z.string().uuid().optional(),
  status: z.nativeEnum(TimetableStatus).optional(),
});

const timetableParamsSchema = z.object({
  id: z.string().uuid(),
});

const periodSchema = z.object({
  day: z.nativeEnum(DayOfWeek),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  courseOfferingId: z.string().uuid().optional(),
  teachingAssignmentId: z.string().uuid().optional(),
  subjectId: z.string().uuid().optional(),
  teacherId: z.string().uuid().optional(),
  roomId: z.string().uuid().optional(),
});

const periodImportSchema = z.object({
  replaceExisting: z.boolean().optional(),
  importJobId: z.string().uuid().optional(),
  periods: z.array(periodSchema).min(1).max(500),
});

const importJobSchema = z.object({
  type: z.nativeEnum(ImportJobType),
  fileUrl: z.string().url(),
});

const importJobQuerySchema = z.object({
  type: z.nativeEnum(ImportJobType).optional(),
  status: z.nativeEnum(ImportJobStatus).optional(),
});

router.get("/rooms", authenticate, requireOrganization, async (req, res, next) => {
  try {
    res.json({ status: "success", data: await listRooms(req.organizationId!) });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/rooms",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: roomSchema }),
  async (req, res, next) => {
    try {
      const room = await createRoom({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: room });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/timetables",
  authenticate,
  requireOrganization,
  validate({ query: timetableQuerySchema }),
  async (req, res, next) => {
    try {
      const timetables = await listTimetables({
        organizationId: req.organizationId!,
        batchId: req.query.batchId as string | undefined,
        semesterId: req.query.semesterId as string | undefined,
        status: req.query.status as TimetableStatus | undefined,
      });
      res.json({ status: "success", data: timetables });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/timetables",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: timetableSchema }),
  async (req, res, next) => {
    try {
      const timetable = await createTimetable({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: timetable });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/timetables/:id/periods",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: timetableParamsSchema, body: periodSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const period = await addTimetablePeriod({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        timetableId: id,
      });
      res.status(201).json({ status: "success", data: period });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/timetables/:id/periods/import",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: timetableParamsSchema, body: periodImportSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const periods = await importTimetablePeriods({
        organizationId: req.organizationId!,
        actor: req.user!,
        timetableId: id,
        periods: req.body.periods,
        replaceExisting: req.body.replaceExisting,
        importJobId: req.body.importJobId,
      });
      res.status(201).json({ status: "success", data: periods });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/timetables/:id/publish",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: timetableParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const timetable = await publishTimetable({
        organizationId: req.organizationId!,
        actor: req.user!,
        timetableId: id,
      });
      res.json({ status: "success", data: timetable });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/import-jobs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ query: importJobQuerySchema }),
  async (req, res, next) => {
    try {
      const jobs = await listImportJobs({
        organizationId: req.organizationId!,
        type: req.query.type as ImportJobType | undefined,
        status: req.query.status as ImportJobStatus | undefined,
      });
      res.json({ status: "success", data: jobs });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/import-jobs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: importJobSchema }),
  async (req, res, next) => {
    try {
      const job = await createImportJob({
        organizationId: req.organizationId!,
        actor: req.user!,
        type: req.body.type,
        fileUrl: req.body.fileUrl,
      });
      res.status(201).json({ status: "success", data: job });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
