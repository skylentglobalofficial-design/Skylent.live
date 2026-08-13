import bcrypt from "bcryptjs";
import { AccountStatus, UserRole } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";
import { getUserFeatureAccess } from "./feature-grant.service.js";

const ORG_REQUIRED_ROLES: UserRole[] = [
  UserRole.ORG_ADMIN,
  UserRole.FACULTY,
  UserRole.STUDENT,
  UserRole.PARENT,
];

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

  const role = input.role ?? UserRole.STUDENT;
  if (ORG_REQUIRED_ROLES.includes(role) && !input.organizationId) {
    throw ApiError.badRequest(
      "organizationId is required for college roles (admin, faculty, student, parent)"
    );
  }

  const password = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      ...input,
      password,
      role,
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

type BulkUserInput = {
  name: string;
  email: string;
  password?: string;
  role?: UserRole;
  phone?: string;
  enrollmentNo?: string;
  batchId?: string;
  designation?: string;
  department?: string;
  admissionRecord?: {
    registrationNo?: string;
    universityEnrollmentNo?: string;
    applicationNo?: string;
    rollNo?: string;
    admissionYear?: string;
    academicBatch?: string;
    admissionCategory?: string;
  };
};

function assertNoDuplicates(values: string[], field: string) {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) {
      throw ApiError.badRequest(`Duplicate ${field} in request`, { field, value });
    }
    seen.add(value);
  }
}

export async function createUsersBulk(input: {
  organizationId?: string;
  defaultPassword?: string;
  users: BulkUserInput[];
}) {
  if (!input.organizationId) {
    throw ApiError.badRequest("organizationId is required");
  }

  if (input.users.length === 0) {
    throw ApiError.badRequest("At least one user is required");
  }

  const emails = input.users.map((user) => user.email);
  const enrollmentNos = input.users.flatMap((user) => user.enrollmentNo ?? []);
  assertNoDuplicates(emails, "email");
  assertNoDuplicates(enrollmentNos, "enrollmentNo");

  for (const user of input.users) {
    if (!user.password && !input.defaultPassword) {
      throw ApiError.badRequest("Each user requires password or defaultPassword");
    }
    if (user.batchId && (user.role ?? UserRole.STUDENT) !== UserRole.STUDENT) {
      throw ApiError.badRequest("batchId can only be assigned to student users");
    }
    if (user.admissionRecord && (user.role ?? UserRole.STUDENT) !== UserRole.STUDENT) {
      throw ApiError.badRequest("admissionRecord can only be assigned to student users");
    }
  }

  const [existingEmail, existingEnrollment] = await Promise.all([
    prisma.user.findFirst({
      where: { email: { in: emails } },
      select: { email: true },
    }),
    enrollmentNos.length
      ? prisma.user.findFirst({
          where: { enrollmentNo: { in: enrollmentNos } },
          select: { enrollmentNo: true },
        })
      : null,
  ]);

  if (existingEmail) {
    throw ApiError.conflict("A user with this email already exists", {
      field: "email",
      value: existingEmail.email,
    });
  }

  if (existingEnrollment) {
    throw ApiError.conflict("A user with this enrollment number already exists", {
      field: "enrollmentNo",
      value: existingEnrollment.enrollmentNo,
    });
  }

  const batchIds = [...new Set(input.users.flatMap((user) => user.batchId ?? []))];
  if (batchIds.length) {
    const validBatchCount = await prisma.batch.count({
      where: { id: { in: batchIds }, organizationId: input.organizationId },
    });

    if (validBatchCount !== batchIds.length) {
      throw ApiError.badRequest("One or more batch IDs are invalid for this organization");
    }
  }

  const uniquePasswords = [
    ...new Set(input.users.map((user) => user.password ?? input.defaultPassword!)),
  ];
  const passwordHashes = new Map(
    await Promise.all(
      uniquePasswords.map(async (password) => [password, await bcrypt.hash(password, 10)] as const)
    )
  );

  const created = await prisma.$transaction(async (tx) => {
    const rows = [];

    for (const user of input.users) {
      const role = user.role ?? UserRole.STUDENT;
      const password = passwordHashes.get(user.password ?? input.defaultPassword!);
      const createdUser = await tx.user.create({
        data: {
          name: user.name,
          email: user.email,
          password: password!,
          role,
          status: AccountStatus.ACTIVE,
          organizationId: input.organizationId,
          phone: user.phone,
          enrollmentNo: user.enrollmentNo,
          batchId: role === UserRole.STUDENT ? user.batchId : undefined,
          designation: user.designation,
          department: user.department,
          ...(role === UserRole.STUDENT && user.admissionRecord
            ? {
                admissionRecord: {
                  create: {
                    organizationId: input.organizationId!,
                    ...user.admissionRecord,
                  },
                },
              }
            : {}),
        },
        include: {
          organization: {
            select: { id: true, name: true, slug: true },
          },
          batch: {
            select: { id: true, name: true },
          },
          admissionRecord: true,
        },
      });

      const { password: _password, ...safeUser } = createdUser;
      rows.push(safeUser);
    }

    return rows;
  });

  return { count: created.length, users: created };
}

export async function listUsers(filters: {
  organizationId?: string;
  role?: UserRole;
  status?: AccountStatus;
  batchId?: string;
  /** When true, only students with no class (batchId null) */
  unassigned?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 20));

  const where = {
    organizationId: filters.organizationId,
    role: filters.role,
    ...(filters.status !== undefined ? { status: filters.status } : {}),
    ...(filters.unassigned
      ? { batchId: null }
      : filters.batchId
        ? { batchId: filters.batchId }
        : {}),
    ...(filters.search?.trim()
      ? {
          OR: [
            { name: { contains: filters.search.trim(), mode: "insensitive" as const } },
            { email: { contains: filters.search.trim(), mode: "insensitive" as const } },
            {
              enrollmentNo: {
                contains: filters.search.trim(),
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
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
    }),
    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  };
}

export async function getUserProfile(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
      batch: {
        select: { id: true, name: true },
      },
    },
  });

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  const { password: _password, ...safeUser } = user;
  const access = await getUserFeatureAccess(id);
  return {
    ...safeUser,
    featureFullAccess: access.fullAccess,
    featureKeys: access.fullAccess ? null : access.features,
  };
}

export async function updateUser(input: {
  id: string;
  actorRole: UserRole;
  actorOrganizationId?: string | null;
  data: {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
    organizationId?: string;
    phone?: string;
    enrollmentNo?: string;
    batchId?: string | null;
    designation?: string;
    department?: string;
    status?: AccountStatus;
  };
}) {
  const existing = await prisma.user.findFirst({
    where: {
      id: input.id,
      ...(input.actorRole === UserRole.SUPER_ADMIN
        ? {}
        : { organizationId: input.actorOrganizationId || undefined }),
    },
  });

  if (!existing) {
    throw ApiError.notFound("User not found");
  }

  if (input.data.email && input.data.email !== existing.email) {
    const duplicate = await prisma.user.findUnique({ where: { email: input.data.email } });
    if (duplicate) {
      throw ApiError.conflict("A user with this email already exists", { field: "email" });
    }
  }

  const updateData = { ...input.data };
  if (input.actorRole !== UserRole.SUPER_ADMIN) {
    delete updateData.organizationId;
  }

  if (updateData.password) {
    updateData.password = await bcrypt.hash(updateData.password, 10);
  } else {
    delete updateData.password;
  }

  const user = await prisma.user.update({
    where: { id: input.id },
    data: updateData,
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

export async function deactivateUser(input: {
  id: string;
  actorRole: UserRole;
  actorOrganizationId?: string | null;
}) {
  const existing = await prisma.user.findFirst({
    where: {
      id: input.id,
      ...(input.actorRole === UserRole.SUPER_ADMIN
        ? {}
        : { organizationId: input.actorOrganizationId || undefined }),
    },
  });

  if (!existing) {
    throw ApiError.notFound("User not found");
  }

  const user = await prisma.user.update({
    where: { id: input.id },
    data: { status: AccountStatus.INACTIVE },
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
