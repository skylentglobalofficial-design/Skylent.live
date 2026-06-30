import type { NextFunction, Request, Response } from "express";
import { recordActivityLog } from "../services/activity-log.service.js";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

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
      organizationId: req.organizationId ?? req.user.organizationId,
      action: `HTTP_${req.method}`,
      details: JSON.stringify({
        path: req.originalUrl,
        route: req.route?.path,
        statusCode: res.statusCode,
      }),
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    }).catch(() => undefined);
  });

  next();
}
