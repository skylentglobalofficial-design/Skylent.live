-- CreateEnum
CREATE TYPE "WebinarStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'LIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WebinarRegistrationStatus" AS ENUM ('PENDING_OTP', 'OTP_VERIFIED', 'PENDING_PAYMENT', 'PAID', 'ATTENDED', 'CREDITS_UNLOCKED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('WEBINAR_REGISTER');

-- CreateEnum
CREATE TYPE "WalletTxnType" AS ENUM ('CREDIT_LOCK', 'UNLOCK', 'REDEEM', 'REFUND', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "AttendanceSource" AS ENUM ('MANUAL', 'ZOOM_SYNC', 'CSV', 'SELF_REPORT');

-- CreateEnum
CREATE TYPE "WebinarPaymentStatus" AS ENUM ('INITIATED', 'SUCCESS', 'FAILED', 'REFUNDED');

-- CreateTable
CREATE TABLE "webinars" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "description" TEXT,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 90,
    "priceInr" INTEGER NOT NULL DEFAULT 99,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "capacity" INTEGER,
    "status" "WebinarStatus" NOT NULL DEFAULT 'DRAFT',
    "zoomJoinUrl" TEXT,
    "zoomMeetingId" TEXT,
    "zoomPasscode" TEXT,
    "minAttendanceMinutes" INTEGER NOT NULL DEFAULT 30,
    "speakerName" TEXT,
    "speakerTitle" TEXT,
    "speakerBio" TEXT,
    "speakerImageUrl" TEXT,
    "heroImageUrl" TEXT,
    "whatYoullLearn" JSONB,
    "whyAttend" JSONB,
    "agenda" JSONB,
    "faqs" JSONB,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webinars_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webinar_registrations" (
    "id" TEXT NOT NULL,
    "webinarId" TEXT NOT NULL,
    "userId" TEXT,
    "registrationCode" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "collegeName" TEXT NOT NULL,
    "graduationYear" TEXT NOT NULL,
    "currentStatus" TEXT NOT NULL,
    "status" "WebinarRegistrationStatus" NOT NULL DEFAULT 'PENDING_OTP',
    "otpVerifiedAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "attendedAt" TIMESTAMP(3),
    "creditsUnlockedAt" TIMESTAMP(3),
    "razorpayOrderId" TEXT,
    "amountInr" INTEGER NOT NULL DEFAULT 99,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webinar_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webinar_payments" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "amountInr" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "WebinarPaymentStatus" NOT NULL DEFAULT 'INITIATED',
    "provider" TEXT NOT NULL DEFAULT 'razorpay',
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "rawPayload" JSONB,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webinar_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_challenges" (
    "id" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "email" TEXT,
    "purpose" "OtpPurpose" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "balanceCredits" INTEGER NOT NULL DEFAULT 0,
    "lockedCredits" INTEGER NOT NULL DEFAULT 0,
    "unlockedCredits" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR_CREDITS',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_ledger" (
    "id" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "type" "WalletTxnType" NOT NULL,
    "amount" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "lockedAfter" INTEGER NOT NULL,
    "unlockedAfter" INTEGER NOT NULL,
    "referenceType" TEXT,
    "referenceId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webinar_attendance" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "qualifies" BOOLEAN NOT NULL DEFAULT false,
    "source" "AttendanceSource" NOT NULL DEFAULT 'MANUAL',
    "zoomUserName" TEXT,
    "zoomEmail" TEXT,
    "joinedAt" TIMESTAMP(3),
    "leftAt" TIMESTAMP(3),
    "markedById" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "webinar_attendance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "webinars_slug_key" ON "webinars"("slug");

-- CreateIndex
CREATE INDEX "webinars_status_startsAt_idx" ON "webinars"("status", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "webinar_registrations_registrationCode_key" ON "webinar_registrations"("registrationCode");

-- CreateIndex
CREATE INDEX "webinar_registrations_webinarId_status_idx" ON "webinar_registrations"("webinarId", "status");

-- CreateIndex
CREATE INDEX "webinar_registrations_email_idx" ON "webinar_registrations"("email");

-- CreateIndex
CREATE INDEX "webinar_registrations_mobile_idx" ON "webinar_registrations"("mobile");

-- CreateIndex
CREATE UNIQUE INDEX "webinar_registrations_webinarId_email_key" ON "webinar_registrations"("webinarId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "webinar_registrations_webinarId_mobile_key" ON "webinar_registrations"("webinarId", "mobile");

-- CreateIndex
CREATE UNIQUE INDEX "webinar_payments_razorpayOrderId_key" ON "webinar_payments"("razorpayOrderId");

-- CreateIndex
CREATE INDEX "webinar_payments_registrationId_status_idx" ON "webinar_payments"("registrationId", "status");

-- CreateIndex
CREATE INDEX "otp_challenges_mobile_purpose_createdAt_idx" ON "otp_challenges"("mobile", "purpose", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_userId_key" ON "wallets"("userId");

-- CreateIndex
CREATE INDEX "wallet_ledger_walletId_createdAt_idx" ON "wallet_ledger"("walletId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "webinar_attendance_registrationId_key" ON "webinar_attendance"("registrationId");

-- AddForeignKey
ALTER TABLE "webinars" ADD CONSTRAINT "webinars_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webinar_registrations" ADD CONSTRAINT "webinar_registrations_webinarId_fkey" FOREIGN KEY ("webinarId") REFERENCES "webinars"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webinar_registrations" ADD CONSTRAINT "webinar_registrations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webinar_payments" ADD CONSTRAINT "webinar_payments_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "webinar_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_ledger" ADD CONSTRAINT "wallet_ledger_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webinar_attendance" ADD CONSTRAINT "webinar_attendance_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "webinar_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webinar_attendance" ADD CONSTRAINT "webinar_attendance_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
