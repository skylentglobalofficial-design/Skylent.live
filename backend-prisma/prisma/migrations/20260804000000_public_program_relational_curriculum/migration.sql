CREATE TABLE "public_program_modules" (
    "id" TEXT NOT NULL,
    "publicProgramId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'module',
    "description" TEXT,
    "instructions" TEXT,
    "resourceUrl" TEXT,
    "videoUrl" TEXT,
    "duration" TEXT,
    "dueDate" TEXT,
    "timeLimit" INTEGER,
    "passingScore" INTEGER,
    "maxAttempts" INTEGER,
    "maxMarks" INTEGER,
    "links" JSONB,
    "questions" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_program_modules_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "public_program_lessons" (
    "id" TEXT NOT NULL,
    "publicProgramModuleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "videoUrl" TEXT,
    "resourceUrl" TEXT,
    "duration" TEXT,
    "links" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_program_lessons_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "public_program_modules_publicProgramId_sortOrder_idx"
ON "public_program_modules"("publicProgramId", "sortOrder");

CREATE INDEX "public_program_lessons_publicProgramModuleId_sortOrder_idx"
ON "public_program_lessons"("publicProgramModuleId", "sortOrder");

ALTER TABLE "public_program_modules"
ADD CONSTRAINT "public_program_modules_publicProgramId_fkey"
FOREIGN KEY ("publicProgramId") REFERENCES "public_programs"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_program_lessons"
ADD CONSTRAINT "public_program_lessons_publicProgramModuleId_fkey"
FOREIGN KEY ("publicProgramModuleId") REFERENCES "public_program_modules"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
