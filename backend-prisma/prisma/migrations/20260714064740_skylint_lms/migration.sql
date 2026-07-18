-- Safe rename: only if the old truncated index name still exists.
-- On Neon, the unique index already exists as
-- course_offerings_subjectId_batchId_semesterId_academicYearI_key
-- (includes mode). The source name below does not exist there.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'i'
      AND n.nspname = 'public'
      AND c.relname = 'course_offerings_subjectId_batchId_semesterId_academicYearId_co'
  ) THEN
    EXECUTE 'ALTER INDEX "course_offerings_subjectId_batchId_semesterId_academicYearId_co" RENAME TO "course_offerings_subjectId_batchId_semesterId_academicYearI_key"';
  END IF;
END $$;
