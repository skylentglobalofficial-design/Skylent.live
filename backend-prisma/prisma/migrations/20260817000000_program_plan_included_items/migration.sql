ALTER TABLE "public_program_enrollments"
ADD COLUMN "includedItemIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "entitlementsFrozen" BOOLEAN NOT NULL DEFAULT false;
