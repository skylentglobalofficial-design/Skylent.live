import { Router } from "express";
import { z } from "zod";
import { authenticate, validate } from "../middleware/index.js";
import { authRateLimiter } from "../lib/rate-limiter.js";
import {
  getGoogleClientIdPublic,
  login,
  loginWithGoogle,
  registerOpenStudent,
  setPassword,
} from "../services/auth.service.js";
import { recordActivityLog } from "../services/activity-log.service.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const googleLoginSchema = z.object({
  idToken: z.string().min(20),
});

const registerOpenSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().min(7).max(20).optional(),
  referralCode: z.string().min(4).max(32).optional(),
});

const setPasswordSchema = z.object({
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

router.post("/login", authRateLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const result = await login(req.body.email, req.body.password);
    await recordActivityLog({
      userId: result.user.id,
      organizationId: result.user.organizationId,
      action: "AUTH_LOGIN",
      details: "User logged in",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    }).catch(() => undefined);
    res.json({ status: "success", data: result });
  } catch (error) {
    next(error);
  }
});

/** Public client id for Google Identity Services button */
router.get("/google-client-id", (_req, res) => {
  res.json({
    status: "success",
    data: { clientId: getGoogleClientIdPublic() },
  });
});

/** Google ID token sign-in / sign-up (open learners + existing linked users) */
router.post(
  "/google",
  authRateLimiter,
  validate({ body: googleLoginSchema }),
  async (req, res, next) => {
    try {
      const result = await loginWithGoogle(req.body.idToken);
      await recordActivityLog({
        userId: result.user.id as string,
        organizationId: (result.user.organizationId as string | null) ?? null,
        action: "AUTH_LOGIN_GOOGLE",
        details: "User signed in with Google",
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      }).catch(() => undefined);
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

/** Public signup for independent certification learners (no college). */
router.post(
  "/register-open",
  authRateLimiter,
  validate({ body: registerOpenSchema }),
  async (req, res, next) => {
    try {
      const result = await registerOpenStudent(req.body);
      await recordActivityLog({
        userId: result.user.id,
        organizationId: null,
        action: "AUTH_REGISTER_OPEN",
        details: "Open student registered",
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      }).catch(() => undefined);
      res.status(201).json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * Authenticated set/update password.
 * Used after webinar payment auto-login so users can sign in later with email + password.
 */
router.post(
  "/set-password",
  authenticate,
  authRateLimiter,
  validate({ body: setPasswordSchema }),
  async (req, res, next) => {
    try {
      const result = await setPassword(req.user!.id, req.body.password);
      await recordActivityLog({
        userId: req.user!.id,
        organizationId: req.user!.organizationId ?? null,
        action: "AUTH_SET_PASSWORD",
        details: "User set password",
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      }).catch(() => undefined);
      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
