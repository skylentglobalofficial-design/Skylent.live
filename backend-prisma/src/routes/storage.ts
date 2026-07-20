import { Router } from "express";
import { z } from "zod";
import { authenticate, requireOrganization, validate } from "../middleware/index.js";
import { createPresignedUploadUrl } from "../lib/storage.js";

const router = Router();

const allowedUploadContentTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/csv",
  "video/mp4",
] as const;

const presignedUploadSchema = z.object({
  key: z
    .string()
    .min(1)
    .max(500)
    .regex(/^[a-zA-Z0-9/_.,=-]+$/)
    .refine((value) => !value.startsWith("/") && !value.endsWith("/"), {
      message: "Upload key cannot start or end with a slash",
    })
    .refine((value) => !value.includes("//"), {
      message: "Upload key cannot contain empty path segments",
    })
    .refine((value) => !value.split("/").includes(".."), {
      message: "Upload key cannot contain parent directory segments",
    }),
  contentType: z.enum(allowedUploadContentTypes),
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
