import {
  AccountStatus,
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
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

export function createAcademicYear(input: {
  organizationId: string;
  name: string;
  fromDate: Date;
  toDate: Date;
  status?: AcademicYearStatus;
}) {
  return prisma.academicYear.create({ data: input });
}

export function listAcademicYears(organizationId: string) {
  return prisma.academicYear.findMany({
    where: { organizationId },
    orderBy: { fromDate: "desc" },
  });
}

export function createSemester(input: {
  name: string;
  academicYearId: string;
  organizationId: string;
  fromDate: Date;
  toDate: Date;
  status?: SemesterStatus;
}) {
  return prisma.semester.create({ data: input });
}

export function listSemesters(organizationId: string, academicYearId?: string) {
  return prisma.semester.findMany({
    where: { organizationId, academicYearId },
    orderBy: { fromDate: "asc" },
  });
}

export function createProgram(input: {
  name: string;
  code: string;
  organizationId: string;
  description?: string;
  category?: string;
  durationYears?: number;
  totalSemesters?: number;
  visibility?: ProgramVisibility;
}) {
  return prisma.program.create({ data: input });
}

export function listPrograms(organizationId: string) {
  return prisma.program.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    include: { specializations: true },
  });
}

export function createBatch(input: {
  name: string;
  programId: string;
  organizationId: string;
  academicYearId: string;
  currentSemesterId?: string;
  specializationId?: string;
  classTeacherId?: string;
  capacity?: number;
}) {
  return prisma.batch.create({ data: input });
}

export function listBatches(organizationId: string) {
  return prisma.batch.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    include: {
      program: { select: { id: true, name: true, code: true } },
      academicYear: { select: { id: true, name: true } },
      currentSemester: { select: { id: true, name: true } },
      classTeacher: { select: { id: true, name: true, email: true } },
      _count: { select: { students: true, batchSubjects: true, courseOfferings: true } },
    },
  });
}

export function createSubject(input: {
  name: string;
  code: string;
  organizationId: string;
  credits?: number;
  type?: SubjectType;
  description?: string;
  courseOutcomes?: string[];
}) {
  return prisma.subject.create({
    data: {
      ...input,
      courseOutcomes: input.courseOutcomes ?? [],
    },
  });
}

export function listSubjects(organizationId: string) {
  return prisma.subject.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
  });
}

const courseOfferingInclude = {
  subject: { select: { id: true, name: true, code: true, type: true } },
  program: { select: { id: true, name: true, code: true } },
  batch: { select: { id: true, name: true } },
  semester: { select: { id: true, name: true } },
  academicYear: { select: { id: true, name: true } },
  teachingAssignments: {
    include: {
      faculty: { select: { id: true, name: true, email: true } },
    },
  },
  _count: {
    select: { enrollments: true, contentSections: true, assessmentComponents: true },
  },
} as const;

export async function createCourseOffering(input: {
  organizationId: string;
  subjectId: string;
  programId: string;
  batchId: string;
  semesterId: string;
  academicYearId: string;
  title: string;
  shortName?: string;
  component?: CourseComponent;
  credit?: number;
  status?: CourseOfferingStatus;
  mode?: CourseMode;
  isCertificateEnabled?: boolean;
  minWatchPct?: number;
  certificateTitle?: string;
  imageUrl?: string;
  facultyId?: string;
  enrollBatchStudents?: boolean;
}) {
  const {
    facultyId,
    enrollBatchStudents = false,
    mode = CourseMode.ACADEMIC,
    isCertificateEnabled,
    minWatchPct,
    certificateTitle,
    imageUrl,
    ...offeringData
  } = input;

  const certificateOn =
    isCertificateEnabled ?? mode === CourseMode.CERTIFICATE;

  const courseOffering = await prisma.courseOffering.create({
    data: {
      ...offeringData,
      mode,
      isCertificateEnabled: certificateOn,
      minWatchPct: minWatchPct ?? 90,
      certificateTitle,
      imageUrl: imageUrl?.trim() || null,
      status: offeringData.status ?? CourseOfferingStatus.PUBLISHED,
    },
  });

  if (facultyId) {
    await assignFacultyToCourseOffering({
      organizationId: input.organizationId,
      courseOfferingId: courseOffering.id,
      facultyId,
    });
  }

  if (enrollBatchStudents) {
    await enrollBatchStudentsInCourseOffering({
      organizationId: input.organizationId,
      courseOfferingId: courseOffering.id,
      batchId: input.batchId,
    });
  }

  return prisma.courseOffering.findFirst({
    where: { id: courseOffering.id, organizationId: input.organizationId },
    include: courseOfferingInclude,
  });
}

/** Create one offering per batch (same subject/term). */
export async function createCourseOfferingsBulk(input: {
  organizationId: string;
  subjectId: string;
  programId: string;
  batchIds: string[];
  semesterId: string;
  academicYearId: string;
  /** Optional base title; defaults to subject name. Per-batch title = "{base} — {batchName}" when multiple. */
  title?: string;
  shortName?: string;
  component?: CourseComponent;
  credit?: number;
  status?: CourseOfferingStatus;
  mode?: CourseMode;
  isCertificateEnabled?: boolean;
  minWatchPct?: number;
  certificateTitle?: string;
  imageUrl?: string;
  facultyId?: string;
  enrollBatchStudents?: boolean;
}) {
  const uniqueBatchIds = [...new Set(input.batchIds)];
  if (uniqueBatchIds.length === 0) {
    throw ApiError.badRequest("At least one batch is required");
  }

  const batches = await prisma.batch.findMany({
    where: {
      id: { in: uniqueBatchIds },
      organizationId: input.organizationId,
    },
    select: { id: true, name: true },
  });

  if (batches.length !== uniqueBatchIds.length) {
    throw ApiError.badRequest("One or more classes/batches were not found");
  }

  const subject = await prisma.subject.findFirst({
    where: { id: input.subjectId, organizationId: input.organizationId },
    select: { id: true, name: true, code: true },
  });
  if (!subject) {
    throw ApiError.badRequest("Subject not found");
  }

  const baseTitle = input.title?.trim() || subject.name;
  const created = [];

  for (const batch of batches) {
    const title =
      uniqueBatchIds.length === 1 ? baseTitle : `${baseTitle} — ${batch.name}`;

    const offering = await createCourseOffering({
      organizationId: input.organizationId,
      subjectId: input.subjectId,
      programId: input.programId,
      batchId: batch.id,
      semesterId: input.semesterId,
      academicYearId: input.academicYearId,
      title,
      shortName: input.shortName,
      component: input.component,
      credit: input.credit,
      status: input.status,
      mode: input.mode,
      isCertificateEnabled: input.isCertificateEnabled,
      minWatchPct: input.minWatchPct,
      certificateTitle: input.certificateTitle,
      imageUrl: input.imageUrl,
      facultyId: input.facultyId,
      enrollBatchStudents: input.enrollBatchStudents,
    });
    if (offering) created.push(offering);
  }

  return { count: created.length, offerings: created };
}

export async function updateCourseOffering(input: {
  organizationId: string;
  courseOfferingId: string;
  title?: string;
  shortName?: string | null;
  status?: CourseOfferingStatus;
  mode?: CourseMode;
  isCertificateEnabled?: boolean;
  minWatchPct?: number;
  certificateTitle?: string | null;
  imageUrl?: string | null;
}) {
  const existing = await prisma.courseOffering.findFirst({
    where: { id: input.courseOfferingId, organizationId: input.organizationId },
  });
  if (!existing) {
    throw ApiError.notFound("Course offering not found");
  }

  const data: Record<string, unknown> = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.shortName !== undefined) data.shortName = input.shortName;
  if (input.status !== undefined) data.status = input.status;
  if (input.mode !== undefined) data.mode = input.mode;
  if (input.isCertificateEnabled !== undefined) {
    data.isCertificateEnabled = input.isCertificateEnabled;
  }
  if (input.minWatchPct !== undefined) data.minWatchPct = input.minWatchPct;
  if (input.certificateTitle !== undefined) {
    data.certificateTitle = input.certificateTitle;
  }
  if (input.imageUrl !== undefined) {
    data.imageUrl = input.imageUrl?.trim() || null;
  }

  await prisma.courseOffering.update({
    where: { id: input.courseOfferingId },
    data,
  });

  return prisma.courseOffering.findFirst({
    where: { id: input.courseOfferingId, organizationId: input.organizationId },
    include: courseOfferingInclude,
  });
}

export async function getBatch(input: { organizationId: string; batchId: string }) {
  const batch = await prisma.batch.findFirst({
    where: { id: input.batchId, organizationId: input.organizationId },
    include: {
      program: { select: { id: true, name: true, code: true } },
      academicYear: { select: { id: true, name: true } },
      currentSemester: { select: { id: true, name: true } },
      classTeacher: { select: { id: true, name: true, email: true } },
      _count: { select: { students: true, batchSubjects: true, courseOfferings: true } },
    },
  });
  if (!batch) {
    throw ApiError.notFound("Class not found");
  }
  return batch;
}

export async function listBatchStudents(input: {
  organizationId: string;
  batchId: string;
}) {
  await getBatch({ organizationId: input.organizationId, batchId: input.batchId });

  return prisma.user.findMany({
    where: {
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
      batchId: input.batchId,
      status: AccountStatus.ACTIVE,
    },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      enrollmentNo: true,
      phone: true,
      batchId: true,
      status: true,
      createdAt: true,
    },
  });
}

export async function assignStudentsToBatch(input: {
  organizationId: string;
  batchId: string;
  userIds: string[];
}) {
  const batch = await getBatch({
    organizationId: input.organizationId,
    batchId: input.batchId,
  });

  const uniqueIds = [...new Set(input.userIds)];
  if (uniqueIds.length === 0) {
    throw ApiError.badRequest("At least one student is required");
  }

  const students = await prisma.user.findMany({
    where: {
      id: { in: uniqueIds },
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
    },
    select: { id: true },
  });

  if (students.length !== uniqueIds.length) {
    throw ApiError.badRequest("One or more users are not students in this organization");
  }

  const currentCount = await prisma.user.count({
    where: {
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
      batchId: input.batchId,
    },
  });

  const alreadyInBatch = await prisma.user.count({
    where: {
      id: { in: uniqueIds },
      batchId: input.batchId,
    },
  });
  const newAssignments = uniqueIds.length - alreadyInBatch;
  const capacityWarning =
    batch.capacity > 0 && currentCount + newAssignments > batch.capacity
      ? `Class capacity is ${batch.capacity}; roster will be ${currentCount + newAssignments}`
      : null;

  await prisma.user.updateMany({
    where: {
      id: { in: uniqueIds },
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
    },
    data: { batchId: input.batchId },
  });

  const roster = await listBatchStudents({
    organizationId: input.organizationId,
    batchId: input.batchId,
  });

  return {
    assigned: uniqueIds.length,
    capacityWarning,
    students: roster,
  };
}

export async function removeStudentFromBatch(input: {
  organizationId: string;
  batchId: string;
  userId: string;
}) {
  await getBatch({ organizationId: input.organizationId, batchId: input.batchId });

  const student = await prisma.user.findFirst({
    where: {
      id: input.userId,
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
      batchId: input.batchId,
    },
  });

  if (!student) {
    throw ApiError.notFound("Student not found in this class");
  }

  await prisma.user.update({
    where: { id: input.userId },
    data: { batchId: null },
  });

  return { id: input.userId, batchId: null };
}

export async function createStudentInBatch(input: {
  organizationId: string;
  batchId: string;
  name: string;
  email: string;
  password: string;
  enrollmentNo?: string;
  phone?: string;
}) {
  await getBatch({ organizationId: input.organizationId, batchId: input.batchId });

  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw ApiError.conflict("A user with this email already exists", { field: "email" });
  }

  const bcrypt = await import("bcryptjs");
  const password = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      password,
      role: UserRole.STUDENT,
      organizationId: input.organizationId,
      batchId: input.batchId,
      enrollmentNo: input.enrollmentNo,
      phone: input.phone,
      status: AccountStatus.ACTIVE,
    },
    select: {
      id: true,
      name: true,
      email: true,
      enrollmentNo: true,
      phone: true,
      batchId: true,
      status: true,
      createdAt: true,
    },
  });

  return user;
}

export function listCourseOfferings(filters: {
  /** Optional for OPEN_STUDENT — filter only by enrollment when omitted */
  organizationId?: string;
  batchId?: string;
  semesterId?: string;
  academicYearId?: string;
  facultyId?: string;
  studentId?: string;
  mode?: CourseMode;
}) {
  return prisma.courseOffering.findMany({
    where: {
      ...(filters.organizationId ? { organizationId: filters.organizationId } : {}),
      batchId: filters.batchId,
      semesterId: filters.semesterId,
      academicYearId: filters.academicYearId,
      mode: filters.mode,
      ...(filters.facultyId && {
        teachingAssignments: {
          some: { facultyId: filters.facultyId },
        },
      }),
      ...(filters.studentId && {
        enrollments: {
          some: { studentId: filters.studentId },
        },
      }),
    },
    orderBy: { createdAt: "desc" },
    include: {
      subject: { select: { id: true, name: true, code: true, type: true } },
      program: { select: { id: true, name: true, code: true } },
      batch: { select: { id: true, name: true } },
      semester: { select: { id: true, name: true } },
      academicYear: { select: { id: true, name: true } },
      teachingAssignments: {
        include: {
          faculty: { select: { id: true, name: true, email: true } },
        },
      },
      enrollments: filters.studentId
        ? {
            where: { studentId: filters.studentId },
            select: {
              id: true,
              progressPct: true,
              status: true,
              lastAccessedAt: true,
            },
            take: 1,
          }
        : false,
      _count: {
        select: { enrollments: true, contentSections: true, assessmentComponents: true },
      },
    },
  });
}

export function assignFacultyToCourseOffering(input: {
  organizationId: string;
  courseOfferingId: string;
  facultyId: string;
  role?: TeachingAssignmentRole;
}) {
  return prisma.teachingAssignment.create({
    data: {
      ...input,
      role: input.role ?? TeachingAssignmentRole.PRIMARY,
    },
    include: {
      faculty: { select: { id: true, name: true, email: true } },
      courseOffering: { select: { id: true, title: true, shortName: true } },
    },
  });
}

async function assertCourseOffering(organizationId: string, courseOfferingId: string) {
  const courseOffering = await prisma.courseOffering.findFirst({
    where: { id: courseOfferingId, organizationId },
    select: { id: true },
  });

  if (!courseOffering) {
    throw ApiError.notFound("Course offering not found");
  }
}

export async function assignFacultyBulkToCourseOffering(input: {
  organizationId: string;
  courseOfferingId: string;
  facultyIds: string[];
  role?: TeachingAssignmentRole;
}) {
  await assertCourseOffering(input.organizationId, input.courseOfferingId);
  const uniqueFacultyIds = [...new Set(input.facultyIds)];

  const facultyCount = await prisma.user.count({
    where: {
      id: { in: uniqueFacultyIds },
      organizationId: input.organizationId,
      role: UserRole.FACULTY,
    },
  });

  if (facultyCount !== uniqueFacultyIds.length) {
    throw ApiError.badRequest("One or more faculty IDs are invalid for this organization");
  }

  await prisma.teachingAssignment.createMany({
    data: uniqueFacultyIds.map((facultyId) => ({
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      facultyId,
      role: input.role ?? TeachingAssignmentRole.PRIMARY,
    })),
    skipDuplicates: true,
  });

  return prisma.teachingAssignment.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      facultyId: { in: uniqueFacultyIds },
    },
    include: {
      faculty: { select: { id: true, name: true, email: true } },
      courseOffering: { select: { id: true, title: true, shortName: true } },
    },
  });
}

export function enrollStudentInCourseOffering(input: {
  organizationId: string;
  courseOfferingId: string;
  studentId: string;
  registrationType?: RegistrationType;
}) {
  return prisma.courseEnrollment.create({
    data: {
      ...input,
      registrationType: input.registrationType ?? RegistrationType.REGULAR,
    },
    include: {
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
      courseOffering: { select: { id: true, title: true, shortName: true } },
    },
  });
}

export async function enrollStudentsBulkInCourseOffering(input: {
  organizationId: string;
  courseOfferingId: string;
  studentIds: string[];
  registrationType?: RegistrationType;
}) {
  await assertCourseOffering(input.organizationId, input.courseOfferingId);
  const uniqueStudentIds = [...new Set(input.studentIds)];

  // College students in this org, or open (unaffiliated) learners
  const studentCount = await prisma.user.count({
    where: {
      id: { in: uniqueStudentIds },
      OR: [
        {
          organizationId: input.organizationId,
          role: UserRole.STUDENT,
        },
        {
          role: UserRole.OPEN_STUDENT,
          organizationId: null,
        },
      ],
    },
  });

  if (studentCount !== uniqueStudentIds.length) {
    throw ApiError.badRequest(
      "One or more student IDs are invalid (must be college students in this org or open learners)"
    );
  }

  await prisma.courseEnrollment.createMany({
    data: uniqueStudentIds.map((studentId) => ({
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      studentId,
      registrationType: input.registrationType ?? RegistrationType.REGULAR,
    })),
    skipDuplicates: true,
  });

  return prisma.courseEnrollment.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      studentId: { in: uniqueStudentIds },
    },
    include: {
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
      courseOffering: { select: { id: true, title: true, shortName: true } },
    },
  });
}

export async function enrollBatchStudentsInCourseOffering(input: {
  organizationId: string;
  courseOfferingId: string;
  batchId?: string;
  registrationType?: RegistrationType;
}) {
  await assertCourseOffering(input.organizationId, input.courseOfferingId);

  const offering = await prisma.courseOffering.findFirst({
    where: { id: input.courseOfferingId, organizationId: input.organizationId },
    select: { batchId: true },
  });

  const batchId = input.batchId || offering?.batchId;
  if (!batchId) {
    throw ApiError.badRequest("Batch is required to enroll students");
  }

  const students = await prisma.user.findMany({
    where: {
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
      batchId,
    },
    select: { id: true },
  });

  if (students.length === 0) {
    return [];
  }

  return enrollStudentsBulkInCourseOffering({
    organizationId: input.organizationId,
    courseOfferingId: input.courseOfferingId,
    studentIds: students.map((student) => student.id),
    registrationType: input.registrationType,
  });
}
