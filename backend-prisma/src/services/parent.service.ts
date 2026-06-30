import { UserRole } from "@prisma/client";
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

async function assertParentAndStudent(input: {
  organizationId: string;
  parentId: string;
  studentId: string;
}) {
  const [parent, student] = await Promise.all([
    prisma.user.findFirst({
      where: { id: input.parentId, organizationId: input.organizationId, role: UserRole.PARENT },
      select: { id: true },
    }),
    prisma.user.findFirst({
      where: { id: input.studentId, organizationId: input.organizationId, role: UserRole.STUDENT },
      select: { id: true },
    }),
  ]);

  if (!parent) {
    throw ApiError.notFound("Parent user not found");
  }
  if (!student) {
    throw ApiError.notFound("Student user not found");
  }
}

export async function linkParentStudent(input: {
  organizationId: string;
  actor: Actor;
  parentId: string;
  studentId: string;
}) {
  if (!isOrgManager(input.actor)) {
    throw ApiError.forbidden("Only organization admins can manage parent links");
  }

  await assertParentAndStudent(input);

  return prisma.parentStudent.upsert({
    where: {
      parentId_studentId: {
        parentId: input.parentId,
        studentId: input.studentId,
      },
    },
    create: {
      parentId: input.parentId,
      studentId: input.studentId,
    },
    update: {},
    include: {
      parent: { select: { id: true, name: true, email: true, phone: true } },
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          enrollmentNo: true,
          batch: { select: { id: true, name: true } },
        },
      },
    },
  });
}

export async function unlinkParentStudent(input: {
  organizationId: string;
  actor: Actor;
  parentId: string;
  studentId: string;
}) {
  if (!isOrgManager(input.actor)) {
    throw ApiError.forbidden("Only organization admins can manage parent links");
  }

  await assertParentAndStudent(input);

  const result = await prisma.parentStudent.deleteMany({
    where: { parentId: input.parentId, studentId: input.studentId },
  });

  if (result.count === 0) {
    throw ApiError.notFound("Parent-student link not found");
  }

  return { parentId: input.parentId, studentId: input.studentId };
}

export async function listParentChildren(input: {
  organizationId: string;
  actor: Actor;
  parentId: string;
}) {
  if (!isOrgManager(input.actor) && input.actor.id !== input.parentId) {
    throw ApiError.forbidden();
  }

  const parent = await prisma.user.findFirst({
    where: { id: input.parentId, organizationId: input.organizationId, role: UserRole.PARENT },
    select: { id: true },
  });

  if (!parent) {
    throw ApiError.notFound("Parent user not found");
  }

  return prisma.parentStudent.findMany({
    where: {
      parentId: input.parentId,
      student: { organizationId: input.organizationId },
    },
    orderBy: { createdAt: "desc" },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          enrollmentNo: true,
          profilePicUrl: true,
          batch: {
            select: {
              id: true,
              name: true,
              program: { select: { id: true, name: true, code: true } },
              currentSemester: { select: { id: true, name: true } },
            },
          },
          admissionRecord: true,
          studentProfile: true,
        },
      },
    },
  });
}
