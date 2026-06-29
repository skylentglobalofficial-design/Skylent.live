import { Router } from "express";
import { z } from "zod";
import { authenticate, requireOrganization, validate } from "../middleware/index.js";
import { createPresignedUploadUrl } from "../lib/storage.js";

const router = Router();

const presignedUploadSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(500)
    .regex(/^[a-zA-Z0-9/_.,=-]+$/),
  contentType: z.string().min(1).max(120),
});

router.post(
  "/presigned-upload",
  authenticate,
  requireOrganization,
  validate({ body: presignedUploadSchema }),
  async (req, res, next) => {
    try {
      const result = await createPresignedUploadUrl({
        key: `${req.organizationId}/${req.body.key}`,
        contentType: req.body.contentType,
      });

      res.json({ status: "success", data: result });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
