CREATE TABLE "public_programs" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "shortDesc" TEXT,
    "description" TEXT,
    "icon" TEXT NOT NULL DEFAULT 'BookOpen',
    "duration" TEXT,
    "projects" TEXT,
    "skills" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'draft',
    "category" TEXT NOT NULL DEFAULT 'skill',
    "thumbnailUrl" TEXT,
    "startingPrice" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_programs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "public_programs_slug_key" ON "public_programs"("slug");
CREATE INDEX "public_programs_status_sortOrder_idx" ON "public_programs"("status", "sortOrder");
