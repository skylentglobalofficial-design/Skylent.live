import { Router } from "express";
import { z } from "zod";
import {
  AttendanceSource,
  OtpPurpose,
  UserRole,
  WebinarStatus,
} from "@prisma/client";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import { authRateLimiter } from "../lib/rate-limiter.js";
import { sendOtp, verifyOtp } from "../services/otp.service.js";
import {
  adminCreateWebinar,
  adminDeleteWebinar,
  adminGetWebinar,
  adminListRegistrations,
  adminListWebinars,
  adminUpdateWebinar,
  checkDuplicateRegistration,
  createOrResumeRegistration,
  devResetRegistration,
  getPublicWebinarBySlug,
  getRegistrationJoinAccess,
  listPublishedWebinars,
  markAttendance,
  listMyWebinarRegistrations,
  listMyPurchases,
  resolveWebinarRegistrationAccess,
} from "../services/webinar.service.js";
import {
  confirmMockPayment,
  createWebinarPaymentOrder,
  getPaymentMode,
  handleInstamojoWebhook,
  verifyInstamojoPayment,
  verifyRazorpayPayment,
} from "../services/webinar-payment.service.js";
import { getWalletDashboard } from "../services/wallet-rewards.service.js";
import { getUserProfile } from "../services/user.service.js";

const router = Router();

const slugParams = z.object({ slug: z.string().min(1) });
const idParams = z.object({ id: z.string().uuid() });
const registrationIdParams = z.object({ registrationId: z.string().uuid() });

const mobileSchema = z
  .string()
  .min(10)
  .max(15)
  .regex(/^[0-9+\-\s]+$/, "Invalid mobile number");

const registerBodySchema = z
  .object({
    fullName: z.string().min(2).max(100),
    email: z.string().email().max(200),
    mobile: mobileSchema,
    collegeName: z.string().min(2).max(200),
    graduationYear: z.string().min(4).max(10),
    currentStatus: z.string().min(1).max(80),
    otpToken: z.string().min(10).optional(),
    /** Required for email path; omit when already signed in via Google */
    password: z.string().min(8).max(128).optional(),
    confirmPassword: z.string().min(8).max(128).optional(),
    utmSource: z.string().max(100).optional(),
    utmMedium: z.string().max(100).optional(),
    utmCampaign: z.string().max(100).optional(),
  })
  .superRefine((data, ctx) => {
    // Password only required when not authenticated (checked in route via JWT)
    if (data.password || data.confirmPassword) {
      if (!data.password || data.password.length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Password must be at least 8 characters",
          path: ["password"],
        });
      }
      if (data.password !== data.confirmPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Passwords do not match",
          path: ["confirmPassword"],
        });
      }
    }
  });

const checkBodySchema = z.object({
  email: z.string().email(),
  mobile: mobileSchema,
});

const sendOtpSchema = z.object({
  mobile: mobileSchema,
  email: z.string().email().optional(),
  webinarSlug: z.string().min(1).optional(),
});

const verifyOtpSchema = z.object({
  mobile: mobileSchema,
  code: z.string().regex(/^\d{6}$/),
  challengeId: z.string().uuid().optional(),
});

const razorpayVerifySchema = z.object({
  registrationId: z.string().uuid(),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

const markAttendanceSchema = z.object({
  durationSeconds: z.coerce.number().int().min(0).max(60 * 60 * 12),
  source: z.nativeEnum(AttendanceSource).optional(),
  notes: z.string().max(500).optional(),
  zoomUserName: z.string().max(200).optional(),
  zoomEmail: z.string().email().optional(),
  force: z.boolean().optional(),
});

const webinarAdminSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase-kebab-case")
    .optional(),
  title: z.string().min(3).max(200).optional(),
  subtitle: z.string().max(300).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  startsAt: z.coerce.date().optional(),
  durationMinutes: z.coerce.number().int().min(15).max(480).optional(),
  priceInr: z.coerce.number().int().min(0).max(100000).optional(),
  capacity: z.coerce.number().int().min(1).optional().nullable(),
  status: z.nativeEnum(WebinarStatus).optional(),
  zoomJoinUrl: z.string().url().optional().nullable().or(z.literal("")),
  zoomMeetingId: z.string().max(100).optional().nullable(),
  zoomPasscode: z.string().max(50).optional().nullable(),
  minAttendanceMinutes: z.coerce.number().int().min(1).max(480).optional(),
  speakerName: z.string().max(120).optional().nullable(),
  speakerTitle: z.string().max(200).optional().nullable(),
  speakerBio: z.string().max(2000).optional().nullable(),
  speakerImageUrl: z.string().url().optional().nullable().or(z.literal("")),
  heroImageUrl: z.string().url().optional().nullable().or(z.literal("")),
  whatYoullLearn: z.any().optional().nullable(),
  whyAttend: z.any().optional().nullable(),
  agenda: z.any().optional().nullable(),
  faqs: z.any().optional().nullable(),
});

const createWebinarSchema = webinarAdminSchema.extend({
  slug: z
    .string()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase-kebab-case"),
  title: z.string().min(3).max(200),
  startsAt: z.coerce.date(),
});

function emptyToNull<T extends Record<string, unknown>>(obj: T) {
  const out: Record<string, unknown> = { ...obj };
  for (const [k, v] of Object.entries(out)) {
    if (v === "") out[k] = null;
  }
  return out as T;
}

// ─── Dev-only test helpers ───────────────────────────────────

router.post(
  "/webinars/dev/reset-registration",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  authRateLimiter,
  validate({
    body: z.object({
      email: z.string().email().optional(),
      mobile: mobileSchema.optional(),
      webinarSlug: z.string().min(1).optional(),
      /** default true — also delete OPEN_STUDENT + wallet for clean retest */
      deleteUser: z.boolean().optional(),
    }),
  }),
  async (req, res, next) => {
    try {
      if (process.env.STAGE !== "development") {
        res.status(403).json({ status: 403, message: "Not available outside development" });
        return;
      }
      const data = await devResetRegistration({
        email: req.body.email,
        mobile: req.body.mobile,
        webinarSlug: req.body.webinarSlug,
        deleteUser: req.body.deleteUser,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

// ─── Public ──────────────────────────────────────────────────

router.get("/webinars", async (_req, res, next) => {
  try {
    const data = await listPublishedWebinars();
    res.json({ status: "success", data });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/webinars/me",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT, UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const profile = await getUserProfile(req.user!.id);
      const data = await listMyWebinarRegistrations({
        userId: req.user!.id,
        email: profile.email,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/webinars/:slug",
  validate({ params: slugParams }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      const data = await getPublicWebinarBySlug(slug);
      res.json({
        status: "success",
        data: {
          ...data,
          paymentMode: getPaymentMode(),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webinars/:slug/check",
  authRateLimiter,
  validate({ params: slugParams, body: checkBodySchema }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      const data = await checkDuplicateRegistration({
        slug,
        email: req.body.email,
        mobile: req.body.mobile,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Resolve current user's registration for a webinar (signed-in open learners).
 * paid → library; resume_payment → checkout; new → collect missing details.
 */
router.get(
  "/webinars/:slug/my-access",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate({ params: slugParams }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      const profile = await getUserProfile(req.user!.id);
      const data = await resolveWebinarRegistrationAccess({
        slug,
        userId: req.user!.id,
        email: profile.email,
        mobile: profile.phone || undefined,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webinars/otp/send",
  authRateLimiter,
  validate({ body: sendOtpSchema }),
  async (req, res, next) => {
    try {
      const data = await sendOtp({
        mobile: req.body.mobile,
        email: req.body.email,
        purpose: OtpPurpose.WEBINAR_REGISTER,
        metadata: req.body.webinarSlug
          ? { webinarSlug: req.body.webinarSlug }
          : undefined,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webinars/otp/verify",
  authRateLimiter,
  validate({ body: verifyOtpSchema }),
  async (req, res, next) => {
    try {
      const data = await verifyOtp({
        mobile: req.body.mobile,
        code: req.body.code,
        purpose: OtpPurpose.WEBINAR_REGISTER,
        challengeId: req.body.challengeId,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webinars/:slug/register",
  authRateLimiter,
  validate({ params: slugParams, body: registerBodySchema }),
  async (req, res, next) => {
    try {
      const { slug } = req.params as { slug: string };
      const { confirmPassword: _confirm, password, ...rest } = req.body;

      // Optional Bearer: Google-signed-in open learner continuing webinar details
      let authenticatedUserId: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        try {
          const jwt = await import("jsonwebtoken");
          const { jwtSecret } = await import("../config/env.js");
          const payload = jwt.default.verify(
            authHeader.slice(7),
            jwtSecret
          ) as { sub?: string; role?: string };
          if (payload.sub && payload.role === UserRole.OPEN_STUDENT) {
            authenticatedUserId = payload.sub;
          }
        } catch {
          // ignore invalid token — fall back to password path
        }
      }

      if (!authenticatedUserId && !password) {
        res.status(400).json({
          status: 400,
          code: "BAD_REQUEST",
          message: "Password is required (or sign in with Google first)",
        });
        return;
      }

      if (!authenticatedUserId && !rest.otpToken) {
        res.status(400).json({
          status: 400,
          code: "BAD_REQUEST",
          message: "OTP verification is required",
        });
        return;
      }

      const data = await createOrResumeRegistration({
        slug,
        ...rest,
        password,
        authenticatedUserId,
      });
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webinars/payments/create-order",
  authRateLimiter,
  validate({
    body: z.object({ registrationId: z.string().uuid() }),
  }),
  async (req, res, next) => {
    try {
      const data = await createWebinarPaymentOrder(req.body.registrationId);
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webinars/payments/confirm-mock",
  authRateLimiter,
  validate({
    body: z.object({ registrationId: z.string().uuid() }),
  }),
  async (req, res, next) => {
    try {
      const data = await confirmMockPayment(req.body.registrationId);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webinars/payments/verify",
  authRateLimiter,
  validate({ body: razorpayVerifySchema }),
  async (req, res, next) => {
    try {
      const data = await verifyRazorpayPayment({
        registrationId: req.body.registrationId,
        razorpayOrderId: req.body.razorpay_order_id,
        razorpayPaymentId: req.body.razorpay_payment_id,
        razorpaySignature: req.body.razorpay_signature,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

const instamojoVerifySchema = z.object({
  registrationId: z.string().uuid(),
  payment_request_id: z.string().min(1).optional(),
  payment_id: z.string().optional(),
  payment_status: z.string().optional(),
});

/** Client calls after redirect from Instamojo checkout page */
router.post(
  "/webinars/payments/instamojo-verify",
  authRateLimiter,
  validate({ body: instamojoVerifySchema }),
  async (req, res, next) => {
    try {
      const data = await verifyInstamojoPayment({
        registrationId: req.body.registrationId,
        paymentRequestId: req.body.payment_request_id,
        paymentId: req.body.payment_id,
        paymentStatus: req.body.payment_status,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

/** Instamojo server webhook (form body) */
router.post("/webinars/payments/instamojo-webhook", async (req, res, next) => {
  try {
    // Instamojo sends application/x-www-form-urlencoded
    const body = (req.body || {}) as Record<string, string>;
    const flat: Record<string, string> = {};
    for (const [k, v] of Object.entries(body)) {
      flat[k] = Array.isArray(v) ? String(v[0]) : String(v ?? "");
    }
    const data = await handleInstamojoWebhook(flat);
    res.json({ status: "success", data });
  } catch (error) {
    next(error);
  }
});

router.get(
  "/webinars/registrations/:registrationId/join",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT, UserRole.SUPER_ADMIN),
  validate({ params: registrationIdParams }),
  async (req, res, next) => {
    try {
      const { registrationId } = req.params as { registrationId: string };
      const profile = await getUserProfile(req.user!.id);
      const data = await getRegistrationJoinAccess({
        registrationId,
        userId: req.user!.id,
        email: profile.email,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

// ─── Authenticated learner wallet + my webinars / purchases ──

router.get(
  "/wallet/me",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT, UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const data = await getWalletDashboard(req.user!.id);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/purchases/me",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT, UserRole.STUDENT, UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const profile = await getUserProfile(req.user!.id);
      const data = await listMyPurchases({
        userId: req.user!.id,
        email: profile.email,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

// ─── Super admin ─────────────────────────────────────────────

router.get(
  "/admin/webinars",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (_req, res, next) => {
    try {
      const data = await adminListWebinars();
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/webinars/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const data = await adminGetWebinar(id);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/webinars",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ body: createWebinarSchema }),
  async (req, res, next) => {
    try {
      const body = emptyToNull(req.body);
      const data = await adminCreateWebinar(
        {
          slug: body.slug,
          title: body.title,
          subtitle: body.subtitle ?? undefined,
          description: body.description ?? undefined,
          startsAt: body.startsAt,
          durationMinutes: body.durationMinutes,
          priceInr: body.priceInr,
          capacity: body.capacity ?? undefined,
          status: body.status,
          zoomJoinUrl: body.zoomJoinUrl ?? undefined,
          zoomMeetingId: body.zoomMeetingId ?? undefined,
          zoomPasscode: body.zoomPasscode ?? undefined,
          minAttendanceMinutes: body.minAttendanceMinutes,
          speakerName: body.speakerName ?? undefined,
          speakerTitle: body.speakerTitle ?? undefined,
          speakerBio: body.speakerBio ?? undefined,
          speakerImageUrl: body.speakerImageUrl ?? undefined,
          heroImageUrl: body.heroImageUrl ?? undefined,
          whatYoullLearn: body.whatYoullLearn ?? undefined,
          whyAttend: body.whyAttend ?? undefined,
          agenda: body.agenda ?? undefined,
          faqs: body.faqs ?? undefined,
        },
        req.user!.id
      );
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/admin/webinars/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams, body: webinarAdminSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const body = emptyToNull(req.body);
      const data = await adminUpdateWebinar(id, {
        ...(body.slug !== undefined ? { slug: body.slug } : {}),
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.subtitle !== undefined ? { subtitle: body.subtitle } : {}),
        ...(body.description !== undefined
          ? { description: body.description }
          : {}),
        ...(body.startsAt !== undefined ? { startsAt: body.startsAt } : {}),
        ...(body.durationMinutes !== undefined
          ? { durationMinutes: body.durationMinutes }
          : {}),
        ...(body.priceInr !== undefined ? { priceInr: body.priceInr } : {}),
        ...(body.capacity !== undefined ? { capacity: body.capacity } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.zoomJoinUrl !== undefined
          ? { zoomJoinUrl: body.zoomJoinUrl }
          : {}),
        ...(body.zoomMeetingId !== undefined
          ? { zoomMeetingId: body.zoomMeetingId }
          : {}),
        ...(body.zoomPasscode !== undefined
          ? { zoomPasscode: body.zoomPasscode }
          : {}),
        ...(body.minAttendanceMinutes !== undefined
          ? { minAttendanceMinutes: body.minAttendanceMinutes }
          : {}),
        ...(body.speakerName !== undefined
          ? { speakerName: body.speakerName }
          : {}),
        ...(body.speakerTitle !== undefined
          ? { speakerTitle: body.speakerTitle }
          : {}),
        ...(body.speakerBio !== undefined ? { speakerBio: body.speakerBio } : {}),
        ...(body.speakerImageUrl !== undefined
          ? { speakerImageUrl: body.speakerImageUrl }
          : {}),
        ...(body.heroImageUrl !== undefined
          ? { heroImageUrl: body.heroImageUrl }
          : {}),
        ...(body.whatYoullLearn !== undefined
          ? { whatYoullLearn: body.whatYoullLearn }
          : {}),
        ...(body.whyAttend !== undefined ? { whyAttend: body.whyAttend } : {}),
        ...(body.agenda !== undefined ? { agenda: body.agenda } : {}),
        ...(body.faqs !== undefined ? { faqs: body.faqs } : {}),
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.delete(
  "/admin/webinars/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const data = await adminDeleteWebinar(id);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/admin/webinars/:id/registrations",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: idParams }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const data = await adminListRegistrations(id);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/admin/webinars/registrations/:registrationId/attendance",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: registrationIdParams, body: markAttendanceSchema }),
  async (req, res, next) => {
    try {
      const { registrationId } = req.params as { registrationId: string };
      const data = await markAttendance({
        registrationId,
        durationSeconds: req.body.durationSeconds,
        source: req.body.source ?? AttendanceSource.MANUAL,
        notes: req.body.notes,
        zoomUserName: req.body.zoomUserName,
        zoomEmail: req.body.zoomEmail,
        force: req.body.force,
        markedById: req.user!.id,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
