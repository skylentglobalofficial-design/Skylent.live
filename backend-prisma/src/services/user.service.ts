import bcrypt from "bcryptjs";
import { AccountStatus, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
  organizationId?: string;
  phone?: string;
  enrollmentNo?: string;
  batchId?: string;
  designation?: string;
  department?: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw ApiError.conflict("A user with this email already exists", { field: "email" });
  }

  const password = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      ...input,
      password,
      role: input.role ?? UserRole.STUDENT,
      status: AccountStatus.ACTIVE,
    },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
      batch: {
        select: { id: true, name: true },
      },
    },
  });

  const { password: _password, ...safeUser } = user;
  return safeUser;
}

export function listUsers(filters: {
  organizationId?: string;
  role?: UserRole;
  status?: AccountStatus;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 20));

  return prisma.user.findMany({
    where: {
      organizationId: filters.organizationId,
      role: filters.role,
      status: filters.status,
    },
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      phone: true,
      organizationId: true,
      enrollmentNo: true,
      batchId: true,
      designation: true,
      department: true,
      createdAt: true,
      updatedAt: true,
      organization: {
        select: { id: true, name: true, slug: true },
      },
      batch: {
        select: { id: true, name: true },
      },
    },
  });
}
