import { Router } from 'express';
import { generateCertificatePdf } from './certificate-pdf.service';
// import { prisma } from '../db';  // your Prisma client

export const certificateRouter = Router();

// GET /certificates/:id/download
certificateRouter.get('/certificates/:id/download', async (req, res) => {
  const cert = await prisma.certificate.findUnique({ where: { id: req.params.id } });
  if (!cert) return res.status(404).json({ error: 'Certificate not found' });

  const pdfBytes = await generateCertificatePdf({
    studentName: cert.studentNameSnapshot,
    issuedAt: cert.issuedAt,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${cert.certificateNo ?? 'certificate'}.pdf"`,
  );
  res.send(Buffer.from(pdfBytes));
});
