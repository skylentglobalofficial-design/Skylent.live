-- Wallet rewards, earn claims, resume review, resume builder, mentor slots.

ALTER TYPE "WalletTxnType" ADD VALUE IF NOT EXISTS 'EARN';

CREATE TYPE "WalletRewardKey" AS ENUM ('RESUME_REVIEW', 'EBOOK', 'PROMPT_SHEET', 'MENTOR_SESSION', 'RESUME_BUILDER');
CREATE TYPE "WalletEarnKind" AS ENUM ('LINKEDIN_POST', 'GOOGLE_REVIEW', 'REFERRAL');
CREATE TYPE "WalletReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'IN_REVIEW', 'COMPLETED');

ALTER TABLE "users" ADD COLUMN "referralCode" TEXT;
ALTER TABLE "users" ADD COLUMN "referredByUserId" TEXT;

CREATE UNIQUE INDEX "users_referralCode_key" ON "users"("referralCode");
CREATE INDEX "users_referredByUserId_idx" ON "users"("referredByUserId");

ALTER TABLE "users"
  ADD CONSTRAINT "users_referredByUserId_fkey"
  FOREIGN KEY ("referredByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "wallet_redemptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rewardKey" "WalletRewardKey" NOT NULL,
    "creditsSpent" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "wallet_redemptions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "wallet_redemptions_userId_rewardKey_key" ON "wallet_redemptions"("userId", "rewardKey");
CREATE INDEX "wallet_redemptions_userId_idx" ON "wallet_redemptions"("userId");

ALTER TABLE "wallet_redemptions"
  ADD CONSTRAINT "wallet_redemptions_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "wallet_earn_claims" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "WalletEarnKind" NOT NULL,
    "proofUrl" TEXT,
    "note" TEXT,
    "credits" INTEGER NOT NULL,
    "status" "WalletReviewStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "wallet_earn_claims_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "wallet_earn_claims_status_kind_idx" ON "wallet_earn_claims"("status", "kind");
CREATE INDEX "wallet_earn_claims_userId_kind_idx" ON "wallet_earn_claims"("userId", "kind");

ALTER TABLE "wallet_earn_claims"
  ADD CONSTRAINT "wallet_earn_claims_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "wallet_earn_claims"
  ADD CONSTRAINT "wallet_earn_claims_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "resume_review_requests" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "storedPath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "status" "WalletReviewStatus" NOT NULL DEFAULT 'PENDING',
    "expertNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "resume_review_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "resume_review_requests_userId_createdAt_idx" ON "resume_review_requests"("userId", "createdAt");
CREATE INDEX "resume_review_requests_status_idx" ON "resume_review_requests"("status");

ALTER TABLE "resume_review_requests"
  ADD CONSTRAINT "resume_review_requests_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "resume_review_requests"
  ADD CONSTRAINT "resume_review_requests_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "resume_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "resume_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "resume_profiles_userId_key" ON "resume_profiles"("userId");

ALTER TABLE "resume_profiles"
  ADD CONSTRAINT "resume_profiles_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "mentor_slots" (
    "id" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 30,
    "meetingUrl" TEXT NOT NULL,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "bookedById" TEXT,
    "bookedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "mentor_slots_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "mentor_slots_startsAt_idx" ON "mentor_slots"("startsAt");
CREATE INDEX "mentor_slots_bookedById_idx" ON "mentor_slots"("bookedById");

ALTER TABLE "mentor_slots"
  ADD CONSTRAINT "mentor_slots_bookedById_fkey"
  FOREIGN KEY ("bookedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
