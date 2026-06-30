import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/index.js";
import { authRateLimiter } from "../lib/rate-limiter.js";
import { login } from "../services/auth.service.js";
import { recordActivityLog } from "../services/activity-log.service.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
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

export default router;
