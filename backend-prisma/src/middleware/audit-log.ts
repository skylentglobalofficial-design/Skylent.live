import type { NextFunction, Request, Response } from "express";
import { UserRole } from "@prisma/client";
import { recordActivityLog } from "../services/activity-log.service.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function auditAction(req: Request) {
  const path = String(req.originalUrl || "").split("?")[0];
  if (req.method === "POST" && /\/organizations\/?$/.test(path)) return "ORGANIZATION_CREATE";
  if (req.method === "PUT" && /\/organizations\/[^/]+\/status/.test(path)) {
    return "ORGANIZATION_STATUS";
  }
  if (req.method === "DELETE" && /\/organizations\/[^/]+$/.test(path)) {
    return "ORGANIZATION_DELETE";
  }
  if (req.method === "POST" && /\/users\/?$/.test(path)) return "USER_CREATE";
  if (req.method === "PATCH" && /\/users\/[^/]+\/role/.test(path)) return "USER_ROLE_CHANGE";
  if (req.method === "PUT" && /\/users\/[^/]+\/features/.test(path)) {
    return "USER_FEATURES";
  }
  return `HTTP_${req.method}`;
}

function auditOrganizationId(req: Request): string | null | undefined {
  if (req.auditOrganizationId !== undefined) return req.auditOrganizationId;
  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (typeof body.organizationId === "string" && body.organizationId) {
    return body.organizationId;
  }
  const path = String(req.originalUrl || "").split("?")[0];
  const orgMatch = path.match(/\/organizations\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  if (orgMatch) return orgMatch[1];
  if (req.user?.role === UserRole.SUPER_ADMIN) return null;
  return req.organizationId ?? req.user?.organizationId ?? null;
}

export function auditMutations(req: Request, res: Response, next: NextFunction) {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  res.on("finish", () => {
    if (!req.user || res.statusCode >= 400) {
      return;
    }

    recordActivityLog({
      userId: req.user.id,
      organizationId: auditOrganizationId(req),
      action: auditAction(req),
      details: JSON.stringify({
        path: req.originalUrl,
        statusCode: res.statusCode,
      }),
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    }).catch(() => undefined);
  });

  next();
}
