-- CreateEnum
CREATE TYPE "CourseMode" AS ENUM ('ACADEMIC', 'CERTIFICATE');

-- AlterTable: course offering mode + certificate settings
ALTER TABLE "course_offerings" ADD COLUMN "mode" "CourseMode" NOT NULL DEFAULT 'ACADEMIC';
ALTER TABLE "course_offerings" ADD COLUMN "isCertificateEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "course_offerings" ADD COLUMN "minWatchPct" INTEGER NOT NULL DEFAULT 90;
ALTER TABLE "course_offerings" ADD COLUMN "certificateTitle" TEXT;

-- Drop old unique (name truncated by Postgres/Prisma), add mode-aware unique
DROP INDEX IF EXISTS "course_offerings_subjectId_batchId_semesterId_academicYearI_key";
DROP INDEX IF EXISTS "course_offerings_subjectId_batchId_semesterId_academicYearId_component_key";
CREATE UNIQUE INDEX "course_offerings_subjectId_batchId_semesterId_academicYearId_component_mode_key"
  ON "course_offerings"("subjectId", "batchId", "semesterId", "academicYearId", "component", "mode");

CREATE INDEX "course_offerings_mode_idx" ON "course_offerings"("mode");

-- CourseCertificate
CREATE TABLE "course_certificates" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "courseOfferingId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "certificateNo" TEXT NOT NULL,
    "studentNameSnapshot" TEXT NOT NULL,
    "courseTitleSnapshot" TEXT NOT NULL,
    "organizationNameSnapshot" TEXT NOT NULL,
    "progressPct" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pdfUrl" TEXT,

    CONSTRAINT "course_certificates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "course_certificates_certificateNo_key" ON "course_certificates"("certificateNo");
CREATE UNIQUE INDEX "course_certificates_studentId_courseOfferingId_key" ON "course_certificates"("studentId", "courseOfferingId");
CREATE INDEX "course_certificates_organizationId_idx" ON "course_certificates"("organizationId");
CREATE INDEX "course_certificates_courseOfferingId_idx" ON "course_certificates"("courseOfferingId");
CREATE INDEX "course_certificates_studentId_idx" ON "course_certificates"("studentId");

ALTER TABLE "course_certificates" ADD CONSTRAINT "course_certificates_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_certificates" ADD CONSTRAINT "course_certificates_courseOfferingId_fkey" FOREIGN KEY ("courseOfferingId") REFERENCES "course_offerings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "course_certificates" ADD CONSTRAINT "course_certificates_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
