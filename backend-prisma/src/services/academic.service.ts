import {
  AcademicYearStatus,
  CourseComponent,
  CourseOfferingStatus,
  ProgramVisibility,
  RegistrationType,
  SemesterStatus,
  SubjectType,
  TeachingAssignmentRole,
} from "@prisma/client";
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

export function createCourseOffering(input: {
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
}) {
  return prisma.courseOffering.create({ data: input });
}

export function listCourseOfferings(filters: {
  organizationId: string;
  batchId?: string;
  semesterId?: string;
  academicYearId?: string;
  facultyId?: string;
  studentId?: string;
}) {
  return prisma.courseOffering.findMany({
    where: {
      organizationId: filters.organizationId,
      batchId: filters.batchId,
      semesterId: filters.semesterId,
      academicYearId: filters.academicYearId,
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
