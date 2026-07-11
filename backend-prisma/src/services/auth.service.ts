import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AccountStatus } from "@prisma/client";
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
    process.env.JWT_SECRET || "",
    { expiresIn: "7d" }
  );

  const { password: _password, ...safeUser } = user;

  return {
    token,
    user: safeUser,
  };
}
