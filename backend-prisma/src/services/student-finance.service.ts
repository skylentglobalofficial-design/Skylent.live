import {
  Prisma,
  StudentFeePaymentStatus,
  StudentFeeStatus,
  UserRole,
} from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function isFinanceManager(actor: Actor) {
  return actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.ORG_ADMIN;
}

function assertCanManageFinance(actor: Actor) {
  if (!isFinanceManager(actor)) {
    throw ApiError.forbidden("Only organization admins can manage student fees");
  }
}

function decimal(value: number | string | Prisma.Decimal) {
  return new Prisma.Decimal(value);
}

async function assertScopedAcademicRefs(input: {
  organizationId: string;
  academicYearId?: string;
  semesterId?: string;
  batchId?: string;
}) {
  const checks = await Promise.all([
    input.academicYearId
      ? prisma.academicYear.count({
          where: { id: input.academicYearId, organizationId: input.organizationId },
        })
      : 1,
    input.semesterId
      ? prisma.semester.count({
          where: { id: input.semesterId, organizationId: input.organizationId },
        })
      : 1,
    input.batchId
      ? prisma.batch.count({
          where: { id: input.batchId, organizationId: input.organizationId },
        })
      : 1,
  ]);

  if (checks.some((count) => count !== 1)) {
    throw ApiError.badRequest("One or more academic references are invalid for this organization");
  }
}

export async function createFeeStructure(input: {
  organizationId: string;
  actor: Actor;
  name: string;
  description?: string;
  amount: number;
  currency?: string;
  dueDate: Date;
  academicYearId?: string;
  semesterId?: string;
  batchId?: string;
  components?: Prisma.InputJsonValue;
  isActive?: boolean;
}) {
  assertCanManageFinance(input.actor);
  await assertScopedAcademicRefs(input);

  return prisma.feeStructure.create({
    data: {
      organizationId: input.organizationId,
      createdById: input.actor.id,
      name: input.name,
      description: input.description,
      amount: decimal(input.amount),
      currency: input.currency ?? "INR",
      dueDate: input.dueDate,
      academicYearId: input.academicYearId,
      semesterId: input.semesterId,
      batchId: input.batchId,
      components: input.components,
      isActive: input.isActive ?? true,
    },
    include: {
      academicYear: { select: { id: true, name: true } },
      semester: { select: { id: true, name: true } },
      batch: { select: { id: true, name: true } },
    },
  });
}

export function listFeeStructures(input: {
  organizationId: string;
  batchId?: string;
  academicYearId?: string;
  semesterId?: string;
  isActive?: boolean;
}) {
  return prisma.feeStructure.findMany({
    where: {
      organizationId: input.organizationId,
      batchId: input.batchId,
      academicYearId: input.academicYearId,
      semesterId: input.semesterId,
      isActive: input.isActive,
    },
    orderBy: { createdAt: "desc" },
    include: {
      academicYear: { select: { id: true, name: true } },
      semester: { select: { id: true, name: true } },
      batch: { select: { id: true, name: true } },
      _count: { select: { studentFees: true } },
    },
  });
}

export async function updateFeeStructure(input: {
  organizationId: string;
  actor: Actor;
  id: string;
  name?: string;
  description?: string | null;
  amount?: number;
  currency?: string;
  dueDate?: Date;
  components?: Prisma.InputJsonValue | null;
  isActive?: boolean;
}) {
  assertCanManageFinance(input.actor);
  const { organizationId, actor: _actor, id, amount, components, ...updates } = input;
  const data: Prisma.FeeStructureUpdateManyMutationInput = {
    ...updates,
    ...(amount === undefined ? {} : { amount: decimal(amount) }),
    ...(components === undefined
      ? {}
      : { components: components === null ? Prisma.JsonNull : components }),
  };

  const result = await prisma.feeStructure.updateMany({
    where: { id, organizationId },
    data,
  });

  if (result.count === 0) {
    throw ApiError.notFound("Fee structure not found");
  }

  return prisma.feeStructure.findUnique({ where: { id } });
}

export async function assignFeeStructure(input: {
  organizationId: string;
  actor: Actor;
  feeStructureId: string;
  studentIds?: string[];
  batchId?: string;
}) {
  assertCanManageFinance(input.actor);

  const feeStructure = await prisma.feeStructure.findFirst({
    where: { id: input.feeStructureId, organizationId: input.organizationId, isActive: true },
  });

  if (!feeStructure) {
    throw ApiError.notFound("Active fee structure not found");
  }

  let studentIds = [...new Set(input.studentIds ?? [])];

  if (input.batchId) {
    const batch = await prisma.batch.findFirst({
      where: { id: input.batchId, organizationId: input.organizationId },
      select: { id: true },
    });

    if (!batch) {
      throw ApiError.notFound("Batch not found");
    }

    const students = await prisma.user.findMany({
      where: { organizationId: input.organizationId, batchId: input.batchId, role: UserRole.STUDENT },
      select: { id: true },
    });
    studentIds = [...new Set([...studentIds, ...students.map((student) => student.id)])];
  }

  if (studentIds.length === 0) {
    throw ApiError.badRequest("studentIds or batchId is required");
  }

  const validStudentCount = await prisma.user.count({
    where: {
      id: { in: studentIds },
      organizationId: input.organizationId,
      role: UserRole.STUDENT,
    },
  });

  if (validStudentCount !== studentIds.length) {
    throw ApiError.badRequest("One or more student IDs are invalid for this organization");
  }

  await prisma.studentFee.createMany({
    data: studentIds.map((studentId) => ({
      organizationId: input.organizationId,
      feeStructureId: input.feeStructureId,
      studentId,
      amount: feeStructure.amount,
      currency: feeStructure.currency,
      dueDate: feeStructure.dueDate,
    })),
    skipDuplicates: true,
  });

  return prisma.studentFee.findMany({
    where: {
      organizationId: input.organizationId,
      feeStructureId: input.feeStructureId,
      studentId: { in: studentIds },
    },
    include: {
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
      feeStructure: true,
    },
  });
}

export function listStudentFees(input: {
  organizationId: string;
  actor: Actor;
  studentId?: string;
  status?: StudentFeeStatus;
  feeStructureId?: string;
}) {
  const studentId = isFinanceManager(input.actor) ? input.studentId : input.actor.id;

  return prisma.studentFee.findMany({
    where: {
      organizationId: input.organizationId,
      studentId,
      status: input.status,
      feeStructureId: input.feeStructureId,
    },
    orderBy: { dueDate: "asc" },
    include: {
      feeStructure: {
        include: {
          academicYear: { select: { id: true, name: true } },
          semester: { select: { id: true, name: true } },
          batch: { select: { id: true, name: true } },
        },
      },
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function recordStudentFeePayment(input: {
  organizationId: string;
  actor: Actor;
  studentFeeId: string;
  amount: number;
  method?: string;
  providerRef?: string;
  status?: StudentFeePaymentStatus;
  paidAt?: Date;
}) {
  assertCanManageFinance(input.actor);

  const studentFee = await prisma.studentFee.findFirst({
    where: { id: input.studentFeeId, organizationId: input.organizationId },
  });

  if (!studentFee) {
    throw ApiError.notFound("Student fee not found");
  }

  const paymentStatus = input.status ?? StudentFeePaymentStatus.SUCCESS;
  const amount = decimal(input.amount);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.studentFeePayment.create({
      data: {
        organizationId: input.organizationId,
        studentFeeId: input.studentFeeId,
        studentId: studentFee.studentId,
        recordedById: input.actor.id,
        amount,
        currency: studentFee.currency,
        method: input.method,
        providerRef: input.providerRef,
        status: paymentStatus,
        paidAt: paymentStatus === StudentFeePaymentStatus.SUCCESS ? input.paidAt ?? new Date() : input.paidAt,
      },
    });

    if (paymentStatus !== StudentFeePaymentStatus.SUCCESS) {
      return payment;
    }

    const paidAmount = studentFee.paidAmount.plus(amount);
    const status = paidAmount.greaterThanOrEqualTo(studentFee.amount)
      ? StudentFeeStatus.PAID
      : StudentFeeStatus.PARTIAL;

    await tx.studentFee.update({
      where: { id: input.studentFeeId },
      data: {
        paidAmount,
        status,
        paidAt: status === StudentFeeStatus.PAID ? payment.paidAt ?? new Date() : null,
      },
    });

    return payment;
  });
}
