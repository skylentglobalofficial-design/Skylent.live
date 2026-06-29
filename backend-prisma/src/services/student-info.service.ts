import { StudentDocumentType, UserRole } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function isOrgManager(actor: Actor) {
  return actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.ORG_ADMIN;
}

async function assertStudentExists(organizationId: string, studentId: string) {
  const student = await prisma.user.findFirst({
    where: { id: studentId, organizationId, role: UserRole.STUDENT },
    select: { id: true },
  });

  if (!student) {
    throw ApiError.notFound("Student not found");
  }
}

export async function assertCanAccessStudent(input: {
  organizationId: string;
  actor: Actor;
  studentId: string;
}) {
  await assertStudentExists(input.organizationId, input.studentId);

  if (isOrgManager(input.actor) || input.actor.id === input.studentId) {
    return;
  }

  if (input.actor.role === UserRole.PARENT) {
    const link = await prisma.parentStudent.findFirst({
      where: { parentId: input.actor.id, studentId: input.studentId },
    });

    if (link) {
      return;
    }
  }

  if (input.actor.role === UserRole.FACULTY) {
    const courseLink = await prisma.courseEnrollment.findFirst({
      where: {
        studentId: input.studentId,
        organizationId: input.organizationId,
        courseOffering: {
          teachingAssignments: { some: { facultyId: input.actor.id } },
        },
      },
      select: { id: true },
    });

    if (courseLink) {
      return;
    }
  }

  throw ApiError.forbidden();
}

export async function getStudentInformation(input: {
  organizationId: string;
  actor: Actor;
  studentId: string;
}) {
  await assertCanAccessStudent(input);

  return prisma.user.findFirst({
    where: {
      id: input.studentId,
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      profilePicUrl: true,
      enrollmentNo: true,
      batch: {
        select: {
          id: true,
          name: true,
          academicYear: { select: { id: true, name: true } },
          currentSemester: { select: { id: true, name: true } },
          program: { select: { id: true, name: true, code: true } },
        },
      },
      studentProfile: true,
      admissionRecord: true,
      studentBankDetail: true,
      studentDocuments: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function updateStudentProfile(input: {
  organizationId: string;
  actor: Actor;
  studentId: string;
  title?: string;
  displayName?: string;
  gender?: string;
  dateOfBirth?: Date;
  birthPlace?: string;
  birthState?: string;
  nationality?: string;
  religion?: string;
  caste?: string;
  category?: string;
  bloodGroup?: string;
  alternateEmail?: string;
  alternatePhone?: string;
  whatsappPhone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
}) {
  await assertCanAccessStudent(input);
  const { organizationId, actor: _actor, studentId, ...profile } = input;

  return prisma.studentProfile.upsert({
    where: { studentId },
    create: {
      organizationId,
      studentId,
      ...profile,
    },
    update: profile,
  });
}

export async function updateAdmissionRecord(input: {
  organizationId: string;
  actor: Actor;
  studentId: string;
  registrationNo?: string;
  universityEnrollmentNo?: string;
  applicationNo?: string;
  rollNo?: string;
  admissionYear?: string;
  academicBatch?: string;
  admissionCategory?: string;
}) {
  if (!isOrgManager(input.actor)) {
    throw ApiError.forbidden("Only organization admins can update admission records");
  }

  await assertStudentExists(input.organizationId, input.studentId);
  const { organizationId, actor: _actor, studentId, ...record } = input;

  return prisma.admissionRecord.upsert({
    where: { studentId },
    create: {
      organizationId,
      studentId,
      ...record,
    },
    update: record,
  });
}

export async function updateStudentBankDetail(input: {
  organizationId: string;
  actor: Actor;
  studentId: string;
  accountHolder?: string;
  bankName?: string;
  accountNo?: string;
  ifscCode?: string;
  branchName?: string;
}) {
  await assertCanAccessStudent(input);
  const { organizationId, actor: _actor, studentId, ...bank } = input;

  return prisma.studentBankDetail.upsert({
    where: { studentId },
    create: {
      organizationId,
      studentId,
      ...bank,
    },
    update: bank,
  });
}

export async function listStudentDocuments(input: {
  organizationId: string;
  actor: Actor;
  studentId: string;
}) {
  await assertCanAccessStudent(input);

  return prisma.studentDocument.findMany({
    where: { organizationId: input.organizationId, studentId: input.studentId },
    orderBy: { createdAt: "desc" },
  });
}

export async function addStudentDocument(input: {
  organizationId: string;
  actor: Actor;
  studentId: string;
  type: StudentDocumentType;
  title: string;
  fileUrl: string;
}) {
  await assertCanAccessStudent(input);

  return prisma.studentDocument.create({
    data: {
      organizationId: input.organizationId,
      studentId: input.studentId,
      type: input.type,
      title: input.title,
      fileUrl: input.fileUrl,
    },
  });
}

export async function verifyStudentDocument(input: {
  organizationId: string;
  actor: Actor;
  documentId: string;
}) {
  if (!isOrgManager(input.actor)) {
    throw ApiError.forbidden("Only organization admins can verify documents");
  }

  const result = await prisma.studentDocument.updateMany({
    where: { id: input.documentId, organizationId: input.organizationId },
    data: { verifiedAt: new Date() },
  });

  if (result.count === 0) {
    throw ApiError.notFound("Student document not found");
  }

  return prisma.studentDocument.findUnique({ where: { id: input.documentId } });
}
