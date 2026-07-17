import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/index.js";
import { authRateLimiter } from "../lib/rate-limiter.js";
import { login, registerOpenStudent } from "../services/auth.service.js";
import { recordActivityLog } from "../services/activity-log.service.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerOpenSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().min(7).max(20).optional(),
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

export default router;
