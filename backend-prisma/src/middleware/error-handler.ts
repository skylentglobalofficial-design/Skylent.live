import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../lib/api-error.js";

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound("Endpoint not found"));
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ApiError) {
    return res.status(err.status).json(err.toJSON());
  }

  console.error("Unhandled error:", err);
  const apiError = ApiError.internal();
  return res.status(apiError.status).json(apiError.toJSON());
}
