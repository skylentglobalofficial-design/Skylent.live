import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  getCertificateById,
  getCertificateByNumber,
  issueCourseCertificate,
  listMyCertificates,
  renderCertificateHtml,
} from "../services/certificate.service.js";

const router = Router();

const courseParamsSchema = z.object({
  id: z.string().uuid(),
});

const certificateParamsSchema = z.object({
  id: z.string().uuid(),
});

const certificateNoParamsSchema = z.object({
  certificateNo: z.string().min(4),
});

// Public verify endpoint (no auth)
router.get(
  "/certificates/verify/:certificateNo",
  validate({ params: certificateNoParamsSchema }),
  async (req, res, next) => {
    try {
      const { certificateNo } = req.params as { certificateNo: string };
      const data = await getCertificateByNumber(certificateNo);
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/me/certificates",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  async (req, res, next) => {
    try {
      const data = await listMyCertificates({
        organizationId: req.organizationId!,
        studentId: req.user!.id,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/course-offerings/:id/certificate",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ params: courseParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const data = await issueCourseCertificate({
        organizationId: req.organizationId!,
        courseOfferingId: id,
        studentId: req.user!.id,
      });
      res.status(201).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/certificates/:id",
  authenticate,
  requireOrganization,
  validate({ params: certificateParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const data = await getCertificateById({
        organizationId: req.organizationId!,
        certificateId: id,
        actor: req.user!,
      });
      res.json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/certificates/:id/download",
  authenticate,
  requireOrganization,
  validate({ params: certificateParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const certificate = await getCertificateById({
        organizationId: req.organizationId!,
        certificateId: id,
        actor: req.user!,
      });

      const html = renderCertificateHtml(certificate);
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="certificate-${certificate.certificateNo}.html"`
      );
      res.send(html);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
