import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AccountStatus, UserRole } from "@prisma/client";
import { jwtSecret } from "../config/env.js";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

export async function login(rawEmail: string, password: string) {
  const email = rawEmail.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  if (!user) {
    throw ApiError.unauthorized("Invalid credentials");
  }

  if (user.status !== AccountStatus.ACTIVE) {
    throw ApiError.unauthorized(
      user.status === AccountStatus.SUSPENDED
        ? "Account is suspended. Contact your institute admin."
        : "Account is inactive. Contact your institute admin."
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized("Invalid credentials");
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      organizationId: user.organizationId,
    },
    jwtSecret,
    { expiresIn: "7d" }
  );

  const { password: _password, ...safeUser } = user;

  return {
    token,
    user: safeUser,
  };
}

/**
 * Self-serve signup for independent certification learners (no college affiliation).
 */
export async function registerOpenStudent(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw ApiError.conflict("A user with this email already exists", { field: "email" });
  }

  if (input.password.length < 8) {
    throw ApiError.badRequest("Password must be at least 8 characters");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      password: passwordHash,
      role: UserRole.OPEN_STUDENT,
      status: AccountStatus.ACTIVE,
      organizationId: null,
      batchId: null,
      phone: input.phone?.trim() || null,
    },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      organizationId: null,
    },
    jwtSecret,
    { expiresIn: "7d" }
  );

  const { password: _password, ...safeUser } = user;
  return { token, user: safeUser };
}
