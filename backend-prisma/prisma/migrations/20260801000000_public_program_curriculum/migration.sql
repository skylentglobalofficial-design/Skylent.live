-- AlterTable
ALTER TABLE "public_programs" ADD COLUMN IF NOT EXISTS "curriculum" JSONB;
ALTER TABLE "public_programs" ADD COLUMN IF NOT EXISTS "certificate" JSONB;
ALTER TABLE "public_programs" ADD COLUMN IF NOT EXISTS "pricingPlans" JSONB;
ALTER TABLE "public_programs" ADD COLUMN IF NOT EXISTS "highlights" TEXT[] DEFAULT ARRAY[]::TEXT[];
