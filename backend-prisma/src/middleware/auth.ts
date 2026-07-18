import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@prisma/client";
import { jwtSecret } from "../config/env.js";
import { ApiError } from "../lib/api-error.js";

type AccessTokenPayload = {
  sub: string;
  role: UserRole;
  organizationId?: string | null;
};

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    return next(ApiError.unauthorized());
  }

  try {
    const token = authHeader.slice(7);
    const payload = jwt.verify(token, jwtSecret) as AccessTokenPayload;

    req.user = {
      id: payload.sub,
      role: payload.role,
      organizationId: payload.organizationId,
    };
    req.organizationId = payload.organizationId || undefined;

    next();
  } catch {
    next(ApiError.unauthorized());
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }

    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }

    next();
  };
}

export function requireOrganization(req: Request, _res: Response, next: NextFunction) {
  if (!req.organizationId) {
    return next(ApiError.forbidden("User is not associated with an organization"));
  }

  next();
}
