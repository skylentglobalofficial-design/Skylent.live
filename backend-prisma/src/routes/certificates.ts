import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import { ApiError } from "../lib/api-error.js";
import { resolveOrgForCertificate, resolveOrgForCourseOffering } from "../lib/learner-org.js";
import {
  getCertificateById,
  getCertificateByNumber,
  issueCourseCertificate,
  listMyCertificates,
} from "../services/certificate.service.js";
import { generateCertificatePdf } from "../services/certificate-pdf.service.js";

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
  requireRole(UserRole.STUDENT, UserRole.OPEN_STUDENT),
  async (req, res, next) => {
    try {
      const data = await listMyCertificates({
        // College students scoped to org; open students see all their certs
        organizationId:
          req.user!.role === UserRole.OPEN_STUDENT ? undefined : req.organizationId,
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
  requireRole(UserRole.STUDENT, UserRole.OPEN_STUDENT),
  validate({ params: courseParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organizationId = await resolveOrgForCourseOffering(req.user!, id);
      const data = await issueCourseCertificate({
        organizationId,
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
  validate({ params: certificateParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organizationId =
        req.user!.role === UserRole.OPEN_STUDENT
          ? await resolveOrgForCertificate(req.user!, id)
          : req.organizationId;
      if (!organizationId && req.user!.role !== UserRole.OPEN_STUDENT) {
        return next(ApiError.forbidden("User is not associated with an organization"));
      }
      const data = await getCertificateById({
        organizationId: organizationId || undefined,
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
  validate({ params: certificateParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const organizationId =
        req.user!.role === UserRole.OPEN_STUDENT
          ? await resolveOrgForCertificate(req.user!, id)
          : req.organizationId;
      const certificate = await getCertificateById({
        organizationId: organizationId || undefined,
        certificateId: id,
        actor: req.user!,
      });

      const pdfBytes = await generateCertificatePdf({
        studentName: certificate.studentNameSnapshot,
        issuedAt: certificate.issuedAt,
      });

      const filename = `certificate-${certificate.certificateNo}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Length", String(pdfBytes.byteLength));
      res.send(Buffer.from(pdfBytes));
    } catch (error) {
      next(error);
    }
  }
);

export default router;
