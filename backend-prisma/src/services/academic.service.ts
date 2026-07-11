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
      _count: {
        select: { enrollments: true, contentSections: true, assessmentComponents: true },
      },
    },
  });
}

export function listCourseOfferings(filters: {
  organizationId: string;
  batchId?: string;
  semesterId?: string;
  academicYearId?: string;
  facultyId?: string;
  studentId?: string;
  mode?: CourseMode;
}) {
  return prisma.courseOffering.findMany({
    where: {
      organizationId: filters.organizationId,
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

  const studentCount = await prisma.user.count({
    where: {
      id: { in: uniqueStudentIds },
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
    },
  });

  if (studentCount !== uniqueStudentIds.length) {
    throw ApiError.badRequest("One or more student IDs are invalid for this organization");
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
