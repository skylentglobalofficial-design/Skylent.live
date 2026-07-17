import { randomBytes } from "crypto";
import { UserRole } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";
import { recomputeCourseProgress } from "./content.service.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function generateCertificateNo() {
  const year = new Date().getFullYear();
  const token = randomBytes(4).toString("hex").toUpperCase();
  return `EDU-${year}-${token}`;
}

export async function issueCourseCertificate(input: {
  organizationId: string;
  courseOfferingId: string;
  studentId: string;
}) {
  const offering = await prisma.courseOffering.findFirst({
    where: {
      id: input.courseOfferingId,
      organizationId: input.organizationId,
    },
    include: {
      organization: { select: { name: true } },
      subject: { select: { name: true } },
    },
  });

  if (!offering) {
    throw ApiError.notFound("Course offering not found");
  }

  if (!offering.isCertificateEnabled) {
    throw ApiError.badRequest("Certificates are not enabled for this course");
  }

  const enrollment = await prisma.courseEnrollment.findUnique({
    where: {
      studentId_courseOfferingId: {
        studentId: input.studentId,
        courseOfferingId: input.courseOfferingId,
      },
    },
  });

  if (!enrollment) {
    throw ApiError.forbidden("You are not enrolled in this course");
  }

  const existing = await prisma.courseCertificate.findUnique({
    where: {
      studentId_courseOfferingId: {
        studentId: input.studentId,
        courseOfferingId: input.courseOfferingId,
      },
    },
  });

  if (existing) {
    return existing;
  }

  const progress = await recomputeCourseProgress({
    organizationId: input.organizationId,
    courseOfferingId: input.courseOfferingId,
    studentId: input.studentId,
  });

  if (progress.progressPct < 100) {
    throw ApiError.badRequest(
      `Complete the full course to download the certificate (${progress.progressPct}% done)`
    );
  }

  // College students match org; open students have null organizationId
  const student = await prisma.user.findFirst({
    where: {
      id: input.studentId,
      OR: [
        { organizationId: input.organizationId },
        { role: UserRole.OPEN_STUDENT, organizationId: null },
      ],
    },
    select: { name: true, role: true },
  });

  if (!student) {
    throw ApiError.notFound("Student not found");
  }

  const courseTitle =
    offering.certificateTitle?.trim() ||
    offering.title ||
    offering.subject?.name ||
    "Course";

  return prisma.courseCertificate.create({
    data: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      studentId: input.studentId,
      certificateNo: generateCertificateNo(),
      studentNameSnapshot: student.name,
      courseTitleSnapshot: courseTitle,
      organizationNameSnapshot: offering.organization.name,
      progressPct: progress.progressPct,
    },
  });
}

export async function listMyCertificates(input: {
  organizationId?: string | null;
  studentId: string;
}) {
  return prisma.courseCertificate.findMany({
    where: {
      studentId: input.studentId,
      ...(input.organizationId ? { organizationId: input.organizationId } : {}),
    },
    orderBy: { issuedAt: "desc" },
    include: {
      courseOffering: {
        select: {
          id: true,
          title: true,
          mode: true,
          subject: { select: { id: true, name: true, code: true } },
        },
      },
    },
  });
}

export async function getCertificateById(input: {
  organizationId?: string | null;
  certificateId: string;
  actor: Actor;
}) {
  const certificate = await prisma.courseCertificate.findFirst({
    where: {
      id: input.certificateId,
      ...(input.organizationId ? { organizationId: input.organizationId } : {}),
      // Open students can only load their own certs when org is not on the JWT
      ...(input.actor.role === UserRole.OPEN_STUDENT
        ? { studentId: input.actor.id }
        : {}),
    },
    include: {
      courseOffering: {
        select: { id: true, title: true, mode: true },
      },
      student: { select: { id: true, name: true, email: true } },
    },
  });

  if (!certificate) {
    throw ApiError.notFound("Certificate not found");
  }

  const isOwner = certificate.studentId === input.actor.id;
  const isStaff =
    input.actor.role === UserRole.SUPER_ADMIN ||
    input.actor.role === UserRole.ORG_ADMIN ||
    input.actor.role === UserRole.FACULTY;

  if (!isOwner && !isStaff) {
    throw ApiError.forbidden();
  }

  return certificate;
}

export async function getCertificateByNumber(certificateNo: string) {
  const certificate = await prisma.courseCertificate.findUnique({
    where: { certificateNo },
    select: {
      certificateNo: true,
      studentNameSnapshot: true,
      courseTitleSnapshot: true,
      organizationNameSnapshot: true,
      progressPct: true,
      issuedAt: true,
    },
  });

  if (!certificate) {
    throw ApiError.notFound("Certificate not found");
  }

  return { ...certificate, valid: true };
}

export function renderCertificateHtml(certificate: {
  certificateNo: string;
  studentNameSnapshot: string;
  courseTitleSnapshot: string;
  organizationNameSnapshot: string;
  issuedAt: Date;
  progressPct: number;
}) {
  const issued = new Date(certificate.issuedAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Certificate — ${escapeHtml(certificate.certificateNo)}</title>
  <style>
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f3f4f6;
      font-family: Georgia, "Times New Roman", serif;
      color: #111827;
    }
    .cert {
      width: 1000px;
      max-width: 95vw;
      aspect-ratio: 1.414;
      background: linear-gradient(145deg, #fffdf8 0%, #ffffff 50%, #f8fafc 100%);
      border: 12px solid #0f766e;
      outline: 2px solid #d4af37;
      outline-offset: -28px;
      padding: 48px 64px;
      text-align: center;
      position: relative;
      box-shadow: 0 20px 50px rgba(0,0,0,0.12);
    }
    .org { letter-spacing: 0.2em; text-transform: uppercase; font-size: 14px; color: #0f766e; font-weight: 700; }
    h1 { font-size: 42px; margin: 20px 0 8px; color: #0f172a; font-weight: 700; }
    .sub { color: #64748b; font-size: 16px; margin-bottom: 28px; }
    .name { font-size: 36px; color: #0f766e; margin: 16px 0; border-bottom: 2px solid #d4af37; display: inline-block; padding: 0 24px 8px; }
    .course { font-size: 22px; margin: 20px 0; font-style: italic; color: #1e293b; }
    .meta { margin-top: 40px; display: flex; justify-content: space-between; font-size: 13px; color: #475569; }
    .meta strong { display: block; color: #0f172a; font-size: 14px; margin-top: 4px; }
    .seal {
      position: absolute; right: 56px; bottom: 48px;
      width: 88px; height: 88px; border-radius: 50%;
      border: 3px solid #d4af37; display: flex; align-items: center; justify-content: center;
      font-size: 11px; font-family: system-ui, sans-serif; color: #0f766e; font-weight: 700;
      text-transform: uppercase; letter-spacing: 0.05em;
    }
    @media print {
      body { background: white; }
      .cert { box-shadow: none; max-width: none; }
      .no-print { display: none !important; }
    }
    .actions { position: fixed; top: 16px; right: 16px; display: flex; gap: 8px; }
    .actions button {
      font-family: system-ui, sans-serif; border: none; background: #0f766e; color: white;
      padding: 10px 16px; border-radius: 8px; cursor: pointer; font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="actions no-print">
    <button onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="cert">
    <div class="org">${escapeHtml(certificate.organizationNameSnapshot)}</div>
    <h1>Certificate of Completion</h1>
    <div class="sub">This is to certify that</div>
    <div class="name">${escapeHtml(certificate.studentNameSnapshot)}</div>
    <div class="sub">has successfully completed the course</div>
    <div class="course">“${escapeHtml(certificate.courseTitleSnapshot)}”</div>
    <div class="sub">with ${certificate.progressPct}% completion of all required modules.</div>
    <div class="meta">
      <div>
        Date of issue
        <strong>${escapeHtml(issued)}</strong>
      </div>
      <div style="text-align:right">
        Certificate ID
        <strong>${escapeHtml(certificate.certificateNo)}</strong>
      </div>
    </div>
    <div class="seal">Verified<br/>Complete</div>
  </div>
</body>
</html>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
