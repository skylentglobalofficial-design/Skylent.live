import { AssignmentStatus, ItemProgressStatus, ItemType, UserRole } from "@prisma/client";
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

async function getCourseForAssignment(input: {
  organizationId: string;
  courseOfferingId: string;
  actor: Actor;
  requireManage?: boolean;
}) {
  const courseOffering = await prisma.courseOffering.findFirst({
    where: { id: input.courseOfferingId, organizationId: input.organizationId },
    select: {
      id: true,
      subjectId: true,
      batchId: true,
      title: true,
      teachingAssignments: {
        where: { facultyId: input.actor.id },
        select: { id: true },
      },
      enrollments: {
        where: { studentId: input.actor.id },
        select: { id: true },
      },
    },
  });

  if (!courseOffering) {
    throw ApiError.notFound("Course offering not found");
  }

  if (isOrgManager(input.actor)) {
    return courseOffering;
  }

  if (input.actor.role === UserRole.FACULTY && courseOffering.teachingAssignments.length > 0) {
    return courseOffering;
  }

  if (input.requireManage) {
    throw ApiError.forbidden("Faculty is not assigned to this course");
  }

  if (input.actor.role === UserRole.STUDENT && courseOffering.enrollments.length > 0) {
    return courseOffering;
  }

  throw ApiError.forbidden();
}

async function getAssignmentForAccess(input: {
  organizationId: string;
  assignmentId: string;
  actor: Actor;
  requireManage?: boolean;
}) {
  const assignment = await prisma.assignment.findFirst({
    where: { id: input.assignmentId, organizationId: input.organizationId },
    include: {
      courseOffering: {
        select: {
          id: true,
          teachingAssignments: {
            where: { facultyId: input.actor.id },
            select: { id: true },
          },
          enrollments: {
            where: { studentId: input.actor.id },
            select: { id: true },
          },
        },
      },
      item: true,
    },
  });

  if (!assignment) {
    throw ApiError.notFound("Assignment not found");
  }

  if (isOrgManager(input.actor)) {
    return assignment;
  }

  if (input.actor.role === UserRole.FACULTY) {
    if (
      assignment.createdBy === input.actor.id ||
      assignment.courseOffering.teachingAssignments.length > 0
    ) {
      return assignment;
    }
    throw ApiError.forbidden("Faculty is not assigned to this assignment");
  }

  if (input.requireManage) {
    throw ApiError.forbidden();
  }

  if (
    input.actor.role === UserRole.STUDENT &&
    assignment.status !== AssignmentStatus.DRAFT &&
    assignment.courseOffering.enrollments.length > 0
  ) {
    return assignment;
  }

  throw ApiError.forbidden();
}

async function assertSectionBelongsToCourse(input: {
  organizationId: string;
  sectionId: string;
  courseOfferingId: string;
}) {
  const section = await prisma.contentSection.findFirst({
    where: {
      id: input.sectionId,
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
    },
    select: { id: true },
  });

  if (!section) {
    throw ApiError.notFound("Content section not found for this course");
  }
}

export async function createAssignment(input: {
  organizationId: string;
  actor: Actor;
  courseOfferingId: string;
  title: string;
  description?: string;
  dueDate: Date;
  maxMarks?: number;
  status?: AssignmentStatus;
  sectionId?: string;
  position?: number;
  isMandatory?: boolean;
}) {
  const courseOffering = await getCourseForAssignment({ ...input, requireManage: true });
  const status = input.status ?? AssignmentStatus.DRAFT;

  if (input.sectionId) {
    await assertSectionBelongsToCourse({
      organizationId: input.organizationId,
      sectionId: input.sectionId,
      courseOfferingId: input.courseOfferingId,
    });
  }

  return prisma.$transaction(async (tx) => {
    const assignment = await tx.assignment.create({
      data: {
        organizationId: input.organizationId,
        courseOfferingId: input.courseOfferingId,
        subjectId: courseOffering.subjectId,
        batchId: courseOffering.batchId,
        createdBy: input.actor.id,
        title: input.title,
        description: input.description,
        dueDate: input.dueDate,
        maxMarks: input.maxMarks ?? 100,
        status,
      },
    });

    if (!input.sectionId) {
      return assignment;
    }

    await tx.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: input.sectionId,
        courseOfferingId: input.courseOfferingId,
        subjectId: courseOffering.subjectId,
        type: ItemType.ASSIGNMENT,
        title: input.title,
        assignmentId: assignment.id,
        position: input.position ?? 0,
        isPublished: status === AssignmentStatus.PUBLISHED,
        isMandatory: input.isMandatory ?? true,
      },
    });

    return assignment;
  });
}

export function listAssignments(input: {
  organizationId: string;
  actor: Actor;
  courseOfferingId?: string;
  status?: AssignmentStatus;
}) {
  if (input.actor.role === UserRole.STUDENT && input.status === AssignmentStatus.DRAFT) {
    throw ApiError.forbidden("Students cannot access draft assignments");
  }

  const visibleStatuses =
    input.actor.role === UserRole.STUDENT && !input.status
      ? { in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] }
      : input.status;

  return prisma.assignment.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      status: visibleStatuses,
      ...(input.actor.role === UserRole.FACULTY && {
        courseOffering: {
          teachingAssignments: { some: { facultyId: input.actor.id } },
        },
      }),
      ...(input.actor.role === UserRole.STUDENT && {
        courseOffering: {
          enrollments: { some: { studentId: input.actor.id } },
        },
      }),
    },
    orderBy: { dueDate: "asc" },
    include: {
      courseOffering: { select: { id: true, title: true } },
      creator: { select: { id: true, name: true, email: true } },
      submissions:
        input.actor.role === UserRole.STUDENT
          ? { where: { studentId: input.actor.id } }
          : false,
      _count: { select: { submissions: true } },
    },
  });
}

export async function getAssignment(input: {
  organizationId: string;
  actor: Actor;
  assignmentId: string;
}) {
  await getAssignmentForAccess(input);

  return prisma.assignment.findUnique({
    where: { id: input.assignmentId },
    include: {
      courseOffering: { select: { id: true, title: true } },
      subject: { select: { id: true, name: true, code: true } },
      batch: { select: { id: true, name: true } },
      creator: { select: { id: true, name: true, email: true } },
      item: true,
      submissions:
        input.actor.role === UserRole.STUDENT
          ? { where: { studentId: input.actor.id } }
          : {
              include: {
                student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
              },
            },
    },
  });
}

export async function updateAssignment(input: {
  organizationId: string;
  actor: Actor;
  assignmentId: string;
  title?: string;
  description?: string;
  dueDate?: Date;
  maxMarks?: number;
  status?: AssignmentStatus;
}) {
  await getAssignmentForAccess({ ...input, requireManage: true });
  const { organizationId: _organizationId, actor: _actor, assignmentId, ...updates } = input;

  return prisma.$transaction(async (tx) => {
    const assignment = await tx.assignment.update({
      where: { id: assignmentId },
      data: updates,
    });

    await tx.item.updateMany({
      where: { assignmentId },
      data: {
        ...(input.title ? { title: input.title } : {}),
        ...(input.status ? { isPublished: input.status === AssignmentStatus.PUBLISHED } : {}),
      },
    });

    return assignment;
  });
}

export async function submitAssignment(input: {
  organizationId: string;
  actor: Actor;
  assignmentId: string;
  fileUrl?: string;
  textContent?: string;
}) {
  if (input.actor.role !== UserRole.STUDENT) {
    throw ApiError.forbidden("Only students can submit assignments");
  }

  if (!input.fileUrl && !input.textContent) {
    throw ApiError.badRequest("fileUrl or textContent is required");
  }

  const assignment = await getAssignmentForAccess(input);

  if (assignment.status !== AssignmentStatus.PUBLISHED) {
    throw ApiError.badRequest("Assignment is not open for submissions");
  }

  if (assignment.dueDate < new Date()) {
    throw ApiError.badRequest("Assignment due date has passed");
  }

  const submission = await prisma.assignmentSubmission.upsert({
    where: {
      assignmentId_studentId: {
        assignmentId: input.assignmentId,
        studentId: input.actor.id,
      },
    },
    create: {
      assignmentId: input.assignmentId,
      studentId: input.actor.id,
      fileUrl: input.fileUrl,
      textContent: input.textContent,
    },
    update: {
      fileUrl: input.fileUrl,
      textContent: input.textContent,
      submittedAt: new Date(),
      marksObtained: null,
      feedback: null,
      gradedAt: null,
    },
  });

  if (assignment.item) {
    await prisma.itemProgress.upsert({
      where: {
        studentId_itemId: {
          studentId: input.actor.id,
          itemId: assignment.item.id,
        },
      },
      create: {
        organizationId: input.organizationId,
        itemId: assignment.item.id,
        studentId: input.actor.id,
        status: ItemProgressStatus.COMPLETED,
        completedAt: new Date(),
      },
      update: {
        status: ItemProgressStatus.COMPLETED,
        completedAt: new Date(),
      },
    });
  }

  return submission;
}

export async function listAssignmentSubmissions(input: {
  organizationId: string;
  actor: Actor;
  assignmentId: string;
}) {
  await getAssignmentForAccess({ ...input, requireManage: true });

  return prisma.assignmentSubmission.findMany({
    where: { assignmentId: input.assignmentId },
    orderBy: { submittedAt: "desc" },
    include: {
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
    },
  });
}

export async function gradeAssignmentSubmission(input: {
  organizationId: string;
  actor: Actor;
  assignmentId: string;
  studentId: string;
  marksObtained: number;
  feedback?: string;
}) {
  const assignment = await getAssignmentForAccess({ ...input, requireManage: true });

  if (input.marksObtained > assignment.maxMarks) {
    throw ApiError.badRequest("marksObtained cannot exceed assignment maxMarks");
  }

  const submission = await prisma.assignmentSubmission.update({
    where: {
      assignmentId_studentId: {
        assignmentId: input.assignmentId,
        studentId: input.studentId,
      },
    },
    data: {
      marksObtained: input.marksObtained,
      feedback: input.feedback,
      gradedAt: new Date(),
    },
  });

  if (assignment.item) {
    await prisma.itemProgress.updateMany({
      where: { itemId: assignment.item.id, studentId: input.studentId },
      data: { score: input.marksObtained },
    });
  }

  return submission;
}
