import { Router } from "express";
import {
  AcademicYearStatus,
  CourseComponent,
  CourseMode,
  CourseOfferingStatus,
  ProgramVisibility,
  RegistrationType,
  SemesterStatus,
  SubjectType,
  TeachingAssignmentRole,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";
import {
  assignFacultyToCourseOffering,
  assignFacultyBulkToCourseOffering,
  assignStudentsToBatch,
  createAcademicYear,
  createBatch,
  createCourseOffering,
  createCourseOfferingsBulk,
  updateCourseOffering,
  createProgram,
  createSemester,
  createStudentInBatch,
  createSubject,
  enrollStudentsBulkInCourseOffering,
  enrollBatchStudentsInCourseOffering,
  enrollStudentInCourseOffering,
  getBatch,
  listAcademicYears,
  listBatches,
  listBatchStudents,
  listCourseOfferings,
  listPrograms,
  listSemesters,
  listSubjects,
  removeStudentFromBatch,
} from "../services/academic.service.js";

const router = Router();

const academicYearSchema = z.object({
  name: z.string().min(1),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  status: z.nativeEnum(AcademicYearStatus).optional(),
});

const academicYearUpdateSchema = academicYearSchema.partial();

const semesterSchema = z.object({
  name: z.string().min(1),
  academicYearId: z.string().uuid(),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  status: z.nativeEnum(SemesterStatus).optional(),
});

const semesterQuerySchema = z.object({
  academicYearId: z.string().uuid().optional(),
});

const programSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  description: z.string().optional(),
  category: z.string().optional(),
  durationYears: z.coerce.number().int().min(1).optional(),
  totalSemesters: z.coerce.number().int().min(1).optional(),
  visibility: z.nativeEnum(ProgramVisibility).optional(),
});

const batchSchema = z.object({
  name: z.string().min(1),
  programId: z.string().uuid(),
  academicYearId: z.string().uuid(),
  currentSemesterId: z.string().uuid().optional(),
  specializationId: z.string().uuid().optional(),
  classTeacherId: z.string().uuid().optional(),
  capacity: z.coerce.number().int().min(1).optional(),
});

const batchUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  programId: z.string().uuid().optional(),
  academicYearId: z.string().uuid().optional(),
  currentSemesterId: z.string().uuid().nullable().optional(),
  specializationId: z.string().uuid().nullable().optional(),
  classTeacherId: z.string().uuid().nullable().optional(),
  capacity: z.coerce.number().int().min(1).optional(),
});

const subjectSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  credits: z.coerce.number().int().min(0).optional(),
  type: z.nativeEnum(SubjectType).optional(),
  description: z.string().optional(),
  courseOutcomes: z.array(z.string()).optional(),
});

const subjectUpdateSchema = subjectSchema
  .partial()
  .extend({ isActive: z.boolean().optional() });

const courseOfferingSchema = z.object({
  subjectId: z.string().uuid(),
  programId: z.string().uuid(),
  batchId: z.string().uuid(),
  semesterId: z.string().uuid(),
  academicYearId: z.string().uuid(),
  title: z.string().min(1),
  shortName: z.string().optional(),
  component: z.nativeEnum(CourseComponent).optional(),
  credit: z.coerce.number().int().min(0).optional(),
  status: z.nativeEnum(CourseOfferingStatus).optional(),
  mode: z.nativeEnum(CourseMode).optional(),
  isCertificateEnabled: z.boolean().optional(),
  minWatchPct: z.coerce.number().int().min(1).max(100).optional(),
  certificateTitle: z.string().min(1).optional(),
  imageUrl: z.union([z.string().url(), z.literal("")]).optional(),
  facultyId: z.string().uuid().optional(),
  enrollBatchStudents: z.boolean().optional(),
});

/** Multi-batch create: one offering per selected class. */
const courseOfferingBulkSchema = z.object({
  subjectId: z.string().uuid(),
  programId: z.string().uuid(),
  batchIds: z.array(z.string().uuid()).min(1).max(50),
  semesterId: z.string().uuid(),
  academicYearId: z.string().uuid(),
  title: z.string().min(1).optional(),
  shortName: z.string().optional(),
  component: z.nativeEnum(CourseComponent).optional(),
  credit: z.coerce.number().int().min(0).optional(),
  status: z.nativeEnum(CourseOfferingStatus).optional(),
  mode: z.nativeEnum(CourseMode).optional(),
  isCertificateEnabled: z.boolean().optional(),
  minWatchPct: z.coerce.number().int().min(1).max(100).optional(),
  certificateTitle: z.string().min(1).optional(),
  imageUrl: z.union([z.string().url(), z.literal("")]).optional(),
  facultyId: z.string().uuid().optional(),
  enrollBatchStudents: z.boolean().optional(),
});

const courseOfferingUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  shortName: z.string().nullable().optional(),
  status: z.nativeEnum(CourseOfferingStatus).optional(),
  mode: z.nativeEnum(CourseMode).optional(),
  isCertificateEnabled: z.boolean().optional(),
  minWatchPct: z.coerce.number().int().min(1).max(100).optional(),
  certificateTitle: z.string().min(1).nullable().optional(),
  imageUrl: z.union([z.string().url(), z.literal(""), z.null()]).optional(),
});

const batchStudentsAssignSchema = z.object({
  userIds: z.array(z.string().uuid()).min(1).max(500),
});

const batchStudentCreateSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  enrollmentNo: z.string().optional(),
  phone: z.string().optional(),
});

const batchStudentParamsSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
});

const courseOfferingQuerySchema = z.object({
  batchId: z.string().uuid().optional(),
  semesterId: z.string().uuid().optional(),
  academicYearId: z.string().uuid().optional(),
  facultyId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  mode: z.nativeEnum(CourseMode).optional(),
});

const courseOfferingParamsSchema = z.object({
  id: z.string().uuid(),
});

async function assertUpdated(count: number, message: string) {
  if (count === 0) {
    throw ApiError.notFound(message);
  }
}

const teachingAssignmentSchema = z.object({
  facultyId: z.string().uuid(),
  role: z.nativeEnum(TeachingAssignmentRole).optional(),
});

const bulkTeachingAssignmentSchema = z.object({
  facultyIds: z.array(z.string().uuid()).min(1).max(200),
  role: z.nativeEnum(TeachingAssignmentRole).optional(),
});

const courseEnrollmentSchema = z.object({
  studentId: z.string().uuid(),
  registrationType: z.nativeEnum(RegistrationType).optional(),
});

const bulkCourseEnrollmentSchema = z.object({
  studentIds: z.array(z.string().uuid()).min(1).max(500),
  registrationType: z.nativeEnum(RegistrationType).optional(),
});

router.get("/academic-years", authenticate, requireOrganization, async (req, res, next) => {
  try {
    res.json({ status: "success", data: await listAcademicYears(req.organizationId!) });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/academic-years",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: academicYearSchema }),
  async (req, res, next) => {
    try {
      const academicYear = await createAcademicYear({
        ...req.body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: academicYear });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/academic-years/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: academicYearUpdateSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const result = await prisma.academicYear.updateMany({
        where: { id, organizationId: req.organizationId! },
        data: req.body,
      });
      await assertUpdated(result.count, "Academic year not found");
      const academicYear = await prisma.academicYear.findFirst({
        where: { id, organizationId: req.organizationId! },
      });
      res.json({ status: "success", data: academicYear });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/academic-years/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const result = await prisma.academicYear.deleteMany({
        where: { id, organizationId: req.organizationId! },
      });
      await assertUpdated(result.count, "Academic year not found");
      res.json({ status: "success", data: { id } });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/semesters",
  authenticate,
  requireOrganization,
  validate({ query: semesterQuerySchema }),
  async (req, res, next) => {
    try {
      res.json({
        status: "success",
        data: await listSemesters(
          req.organizationId!,
          req.query.academicYearId as string | undefined
        ),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/semesters",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: semesterSchema }),
  async (req, res, next) => {
    try {
      const semester = await createSemester({
        ...req.body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: semester });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/programs", authenticate, requireOrganization, async (req, res, next) => {
  try {
    res.json({ status: "success", data: await listPrograms(req.organizationId!) });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/programs",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: programSchema }),
  async (req, res, next) => {
    try {
      const program = await createProgram({
        ...req.body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: program });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/batches", authenticate, requireOrganization, async (req, res, next) => {
  try {
    res.json({ status: "success", data: await listBatches(req.organizationId!) });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/batches",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: batchSchema }),
  async (req, res, next) => {
    try {
      const batch = await createBatch({
        ...req.body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: batch });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/batches/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: batchUpdateSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const result = await prisma.batch.updateMany({
        where: { id, organizationId: req.organizationId! },
        data: req.body,
      });
      await assertUpdated(result.count, "Batch not found");
      const batch = await prisma.batch.findFirst({
        where: { id, organizationId: req.organizationId! },
        include: {
          program: { select: { id: true, name: true, code: true } },
          academicYear: { select: { id: true, name: true } },
          currentSemester: { select: { id: true, name: true } },
          classTeacher: { select: { id: true, name: true, email: true } },
          _count: { select: { students: true, batchSubjects: true, courseOfferings: true } },
        },
      });
      res.json({ status: "success", data: batch });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/batches/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const result = await prisma.batch.deleteMany({
        where: { id, organizationId: req.organizationId! },
      });
      await assertUpdated(result.count, "Batch not found");
      res.json({ status: "success", data: { id } });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/batches/:id",
  authenticate,
  requireOrganization,
  validate({ params: courseOfferingParamsSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const batch = await getBatch({ organizationId: req.organizationId!, batchId: id });
      res.json({ status: "success", data: batch });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/batches/:id/students",
  authenticate,
  requireOrganization,
  validate({ params: courseOfferingParamsSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const students = await listBatchStudents({
        organizationId: req.organizationId!,
        batchId: id,
      });
      res.json({ status: "success", data: students });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/batches/:id/students",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: batchStudentsAssignSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const result = await assignStudentsToBatch({
        organizationId: req.organizationId!,
        batchId: id,
        userIds: req.body.userIds,
      });
      res.status(200).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/batches/:id/students/create",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: batchStudentCreateSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const student = await createStudentInBatch({
        organizationId: req.organizationId!,
        batchId: id,
        ...req.body,
      });
      res.status(201).json({ status: "success", data: student });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/batches/:id/students/:userId",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: batchStudentParamsSchema }),
  async (req, res, next) => {
    try {
      const { id, userId } = req.params as { id: string; userId: string };
      const result = await removeStudentFromBatch({
        organizationId: req.organizationId!,
        batchId: id,
        userId,
      });
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/subjects", authenticate, requireOrganization, async (req, res, next) => {
  try {
    res.json({ status: "success", data: await listSubjects(req.organizationId!) });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/subjects",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: subjectSchema }),
  async (req, res, next) => {
    try {
      const subject = await createSubject({
        ...req.body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: subject });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/subjects/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: subjectUpdateSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const result = await prisma.subject.updateMany({
        where: { id, organizationId: req.organizationId! },
        data: {
          ...req.body,
          courseOutcomes: req.body.courseOutcomes ?? undefined,
        },
      });
      await assertUpdated(result.count, "Subject not found");
      const subject = await prisma.subject.findFirst({
        where: { id, organizationId: req.organizationId! },
      });
      res.json({ status: "success", data: subject });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/subjects/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema }),
  async (req, res, next) => {
    try {
      const id = (req.params as { id: string }).id;
      const result = await prisma.subject.updateMany({
        where: { id, organizationId: req.organizationId! },
        data: { isActive: false },
      });
      await assertUpdated(result.count, "Subject not found");
      res.json({ status: "success", data: { id } });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/course-offerings",
  authenticate,
  validate({ query: courseOfferingQuerySchema }),
  async (req, res, next) => {
    try {
      let facultyId = req.query.facultyId as string | undefined;
      let studentId = req.query.studentId as string | undefined;

      // Scope role-based views so users only see their own courses by default.
      if (req.user!.role === UserRole.FACULTY) {
        facultyId = req.user!.id;
      }
      if (req.user!.role === UserRole.STUDENT || req.user!.role === UserRole.OPEN_STUDENT) {
        studentId = req.user!.id;
      }
      if (req.user!.role === UserRole.PARENT) {
        // Parents should use parent dashboard; keep empty unless admin filters.
        studentId = studentId || undefined;
      }

      // Open students have no org JWT — list only by enrollment (studentId forced above)
      if (req.user!.role === UserRole.OPEN_STUDENT) {
        res.json({
          status: "success",
          data: await listCourseOfferings({
            studentId: req.user!.id,
            mode: (req.query.mode as CourseMode | undefined) ?? CourseMode.CERTIFICATE,
          }),
        });
        return;
      }

      if (!req.organizationId) {
        return next(ApiError.forbidden("User is not associated with an organization"));
      }

      res.json({
        status: "success",
        data: await listCourseOfferings({
          organizationId: req.organizationId,
          batchId: req.query.batchId as string | undefined,
          semesterId: req.query.semesterId as string | undefined,
          academicYearId: req.query.academicYearId as string | undefined,
          facultyId,
          studentId,
          mode: req.query.mode as CourseMode | undefined,
        }),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: courseOfferingSchema }),
  async (req, res, next) => {
    try {
      const body = { ...req.body };
      if (body.imageUrl === "") body.imageUrl = undefined;
      const courseOffering = await createCourseOffering({
        ...body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: courseOffering });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/bulk",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: courseOfferingBulkSchema }),
  async (req, res, next) => {
    try {
      const body = { ...req.body };
      if (body.imageUrl === "") body.imageUrl = undefined;
      const result = await createCourseOfferingsBulk({
        ...body,
        organizationId: req.organizationId!,
      });
      res.status(201).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/course-offerings/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: courseOfferingUpdateSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const body = { ...req.body };
      if (body.imageUrl === "") body.imageUrl = null;
      const courseOffering = await updateCourseOffering({
        organizationId: req.organizationId!,
        courseOfferingId: id,
        ...body,
      });
      res.json({ status: "success", data: courseOffering });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/:id/teachers",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: teachingAssignmentSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const assignment = await assignFacultyToCourseOffering({
        organizationId: req.organizationId!,
        courseOfferingId: id,
        facultyId: req.body.facultyId,
        role: req.body.role,
      });
      res.status(201).json({ status: "success", data: assignment });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/:id/teachers/bulk",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: bulkTeachingAssignmentSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const assignments = await assignFacultyBulkToCourseOffering({
        organizationId: req.organizationId!,
        courseOfferingId: id,
        facultyIds: req.body.facultyIds,
        role: req.body.role,
      });
      res.status(201).json({ status: "success", data: assignments });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/:id/enrollments",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: courseEnrollmentSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const enrollment = await enrollStudentInCourseOffering({
        organizationId: req.organizationId!,
        courseOfferingId: id,
        studentId: req.body.studentId,
        registrationType: req.body.registrationType,
      });
      res.status(201).json({ status: "success", data: enrollment });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/course-offerings/:id/enrollments",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.FACULTY),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const enrollments = await prisma.courseEnrollment.findMany({
        where: {
          organizationId: req.organizationId!,
          courseOfferingId: id,
          courseOffering: {
            organizationId: req.organizationId!,
            ...(req.user!.role === UserRole.FACULTY
              ? { teachingAssignments: { some: { facultyId: req.user!.id } } }
              : {}),
          },
        },
        orderBy: { student: { name: "asc" } },
        include: {
          student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
        },
      });
      res.json({ status: "success", data: enrollments });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/:id/enrollments/bulk",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema, body: bulkCourseEnrollmentSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const enrollments = await enrollStudentsBulkInCourseOffering({
        organizationId: req.organizationId!,
        courseOfferingId: id,
        studentIds: req.body.studentIds,
        registrationType: req.body.registrationType,
      });
      res.status(201).json({ status: "success", data: enrollments });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/:id/enrollments/from-batch",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: courseOfferingParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const enrollments = await enrollBatchStudentsInCourseOffering({
        organizationId: req.organizationId!,
        courseOfferingId: id,
      });
      res.status(201).json({ status: "success", data: enrollments });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
