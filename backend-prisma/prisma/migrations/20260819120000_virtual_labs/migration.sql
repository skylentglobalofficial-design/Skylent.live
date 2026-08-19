-- Virtual Labs: browser-executed Python/SQL practice and learner attempts.
CREATE TYPE "VirtualLabLanguage" AS ENUM ('PYTHON', 'SQL');
CREATE TYPE "VirtualLabStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "VirtualLabAttemptStatus" AS ENUM ('COMPLETED', 'FAILED', 'SUBMITTED');

CREATE TABLE "virtual_labs" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "language" "VirtualLabLanguage" NOT NULL,
    "instructions" TEXT NOT NULL,
    "starterCode" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL DEFAULT 'beginner',
    "datasetDefinition" JSONB,
    "visibleChecks" JSONB,
    "status" "VirtualLabStatus" NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "virtual_labs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "public_program_labs" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "labId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "points" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "public_program_labs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "virtual_lab_attempts" (
    "id" TEXT NOT NULL,
    "labId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "programId" TEXT,
    "sourceCode" TEXT NOT NULL,
    "engine" TEXT NOT NULL DEFAULT 'browser',
    "status" "VirtualLabAttemptStatus" NOT NULL DEFAULT 'COMPLETED',
    "output" TEXT,
    "error" TEXT,
    "score" INTEGER,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "durationMs" INTEGER,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "virtual_lab_attempts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "virtual_labs_slug_key" ON "virtual_labs"("slug");
CREATE UNIQUE INDEX "public_program_labs_programId_labId_key" ON "public_program_labs"("programId", "labId");
CREATE INDEX "virtual_labs_status_sortOrder_idx" ON "virtual_labs"("status", "sortOrder");
CREATE INDEX "public_program_labs_programId_sortOrder_idx" ON "public_program_labs"("programId", "sortOrder");
CREATE INDEX "public_program_labs_labId_idx" ON "public_program_labs"("labId");
CREATE INDEX "virtual_lab_attempts_userId_labId_createdAt_idx" ON "virtual_lab_attempts"("userId", "labId", "createdAt");
CREATE INDEX "virtual_lab_attempts_programId_labId_idx" ON "virtual_lab_attempts"("programId", "labId");

ALTER TABLE "public_program_labs"
  ADD CONSTRAINT "public_program_labs_programId_fkey"
  FOREIGN KEY ("programId") REFERENCES "public_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "public_program_labs"
  ADD CONSTRAINT "public_program_labs_labId_fkey"
  FOREIGN KEY ("labId") REFERENCES "virtual_labs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "virtual_lab_attempts"
  ADD CONSTRAINT "virtual_lab_attempts_labId_fkey"
  FOREIGN KEY ("labId") REFERENCES "virtual_labs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "virtual_lab_attempts"
  ADD CONSTRAINT "virtual_lab_attempts_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "virtual_lab_attempts"
  ADD CONSTRAINT "virtual_lab_attempts_programId_fkey"
  FOREIGN KEY ("programId") REFERENCES "public_programs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public_program_modules"
  ADD COLUMN "labId" TEXT,
  ADD COLUMN "labLanguage" TEXT,
  ADD COLUMN "starterCode" TEXT,
  ADD COLUMN "datasetDefinition" JSONB,
  ADD COLUMN "visibleChecks" JSONB,
  ADD COLUMN "difficulty" TEXT,
  ADD COLUMN "required" BOOLEAN,
  ADD COLUMN "points" INTEGER;
