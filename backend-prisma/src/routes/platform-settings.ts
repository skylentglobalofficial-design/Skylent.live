import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import {
  getPlatformSetting,
  listPlatformSettings,
  upsertPlatformSetting,
} from "../services/platform-setting.service.js";

const router = Router();

const keyParamsSchema = z.object({
  key: z.string().min(1).regex(/^[a-zA-Z0-9_.:-]+$/),
});

const settingSchema = z.object({
  value: z.string(),
});

router.get(
  "/platform-settings",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (_req, res, next) => {
    try {
      res.json({ status: "success", data: await listPlatformSettings() });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/platform-settings/:key",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: keyParamsSchema }),
  async (req, res, next) => {
    try {
      const { key } = req.params as { key: string };
      res.json({ status: "success", data: await getPlatformSetting(key) });
    } catch (error) {
      next(error);
    }
  }
);

router.put(
  "/platform-settings/:key",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: keyParamsSchema, body: settingSchema }),
  async (req, res, next) => {
    try {
      const { key } = req.params as { key: string };
      const setting = await upsertPlatformSetting({ key, value: req.body.value });
      res.json({ status: "success", data: setting });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
