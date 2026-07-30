import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/index.js";
import { authRateLimiter } from "../lib/rate-limiter.js";
import {
  createPartnerContactSubmission,
  createWebsiteContactSubmission,
} from "../services/contact.service.js";

const router = Router();

const contactBodySchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(255),
  phone: z.string().min(1).max(20),
  message: z.string().min(1).max(5000),
  program: z.string().max(200).optional().nullable(),
  course_interest: z.string().max(200).optional().nullable(),
});

/**
 * Public website contact — same flow as Skylent-platform marketing:
 * POST /api/contact → validate → rate limit → DB → SMTP email (async)
 */
router.post(
  "/contact",
  authRateLimiter,
  validate({ body: contactBodySchema }),
  async (req, res, next) => {
    try {
      const submission = await createWebsiteContactSubmission({
        name: req.body.name,
        email: req.body.email,
        phone: req.body.phone,
        message: req.body.message,
        program: req.body.program || undefined,
        course_interest: req.body.course_interest || undefined,
        ipAddress: getRequestIp(req),
        userAgent: req.headers["user-agent"] || undefined,
      });

      res.status(201).json({
        message: "Message sent successfully!",
        id: submission.id,
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/contact/partner",
  authRateLimiter,
  validate({
    body: z.object({
      institute_name: z.string().min(1).max(200),
      contact_person: z.string().min(1).max(100),
      phone: z.string().min(1).max(20),
      email: z.string().email().max(255),
      message: z.string().min(1).max(5000),
    }),
  }),
  async (req, res, next) => {
    try {
      const submission = await createPartnerContactSubmission({
        institute_name: req.body.institute_name,
        contact_person: req.body.contact_person,
        phone: req.body.phone,
        email: req.body.email,
        message: req.body.message,
        ipAddress: getRequestIp(req),
        userAgent: req.headers["user-agent"] || undefined,
      });

      res.status(201).json({
        message: "Message sent successfully!",
        id: submission.id,
      });
    } catch (error) {
      next(error);
    }
  }
);

function getRequestIp(req: {
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
}) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return String(forwarded[0]).split(",")[0]?.trim() || "unknown";
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp) return realIp;
  return req.ip || req.socket?.remoteAddress || "unknown";
}

export default router;
