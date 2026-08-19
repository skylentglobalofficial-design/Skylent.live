CREATE TABLE "public_program_assignment_submissions" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "note" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_program_assignment_submissions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "public_program_assignment_submissions_moduleId_userId_key"
ON "public_program_assignment_submissions"("moduleId", "userId");

CREATE INDEX "public_program_assignment_submissions_programId_moduleId_submittedAt_idx"
ON "public_program_assignment_submissions"("programId", "moduleId", "submittedAt");

CREATE INDEX "public_program_assignment_submissions_userId_submittedAt_idx"
ON "public_program_assignment_submissions"("userId", "submittedAt");

ALTER TABLE "public_program_assignment_submissions"
ADD CONSTRAINT "public_program_assignment_submissions_programId_fkey"
FOREIGN KEY ("programId") REFERENCES "public_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_program_assignment_submissions"
ADD CONSTRAINT "public_program_assignment_submissions_moduleId_fkey"
FOREIGN KEY ("moduleId") REFERENCES "public_program_modules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_program_assignment_submissions"
ADD CONSTRAINT "public_program_assignment_submissions_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
