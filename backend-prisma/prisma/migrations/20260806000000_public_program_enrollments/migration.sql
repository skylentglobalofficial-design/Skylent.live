CREATE TYPE "PublicProgramEnrollmentStatus" AS ENUM (
  'PENDING_PAYMENT',
  'PAID',
  'CANCELLED',
  'REFUNDED'
);

CREATE TABLE "public_program_enrollments" (
  "id" TEXT NOT NULL,
  "programId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "planName" TEXT,
  "amountInr" INTEGER NOT NULL,
  "status" "PublicProgramEnrollmentStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "purchasedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "public_program_enrollments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "public_program_enrollments_programId_userId_key"
ON "public_program_enrollments"("programId", "userId");

CREATE INDEX "public_program_enrollments_userId_status_idx"
ON "public_program_enrollments"("userId", "status");

CREATE INDEX "public_program_enrollments_programId_status_idx"
ON "public_program_enrollments"("programId", "status");

ALTER TABLE "public_program_enrollments"
ADD CONSTRAINT "public_program_enrollments_programId_fkey"
FOREIGN KEY ("programId") REFERENCES "public_programs"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_program_enrollments"
ADD CONSTRAINT "public_program_enrollments_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
