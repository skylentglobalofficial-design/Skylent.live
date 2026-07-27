import crypto from "crypto";
import jwt from "jsonwebtoken";
import { OtpPurpose, type Prisma } from "@prisma/client";
import { jwtSecret } from "../config/env.js";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";
import { isResendEnabled, sendOtpEmail } from "./email.service.js";
import { isMsg91Enabled, sendOtpSms } from "./sms.service.js";

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const OTP_TOKEN_TTL = "15m";
/** Higher limit in development so local testing is not blocked. */
const MAX_SENDS_PER_HOUR =
  process.env.STAGE === "production" ? 8 : 40;

function hashOtp(code: string) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function generateOtpCode() {
  return String(crypto.randomInt(100000, 999999));
}

export function normalizeMobile(mobile: string) {
  const digits = mobile.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

export async function sendOtp(input: {
  mobile: string;
  email?: string;
  purpose: OtpPurpose;
  metadata?: Prisma.InputJsonValue;
}) {
  const mobile = normalizeMobile(input.mobile);
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    throw ApiError.badRequest("Enter a valid 10-digit Indian mobile number");
  }

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentCount = await prisma.otpChallenge.count({
    where: {
      mobile,
      purpose: input.purpose,
      createdAt: { gte: oneHourAgo },
    },
  });
  if (recentCount >= MAX_SENDS_PER_HOUR) {
    throw ApiError.badRequest("Too many OTP requests. Try again later.");
  }

  const latest = await prisma.otpChallenge.findFirst({
    where: { mobile, purpose: input.purpose },
    orderBy: { createdAt: "desc" },
  });
  if (latest && Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil(
      (RESEND_COOLDOWN_MS - (Date.now() - latest.createdAt.getTime())) / 1000
    );
    throw ApiError.badRequest(`Please wait ${waitSec}s before requesting another OTP`);
  }

  const code = generateOtpCode();
  const email = input.email?.trim().toLowerCase() || null;
  const challenge = await prisma.otpChallenge.create({
    data: {
      mobile,
      email,
      purpose: input.purpose,
      codeHash: hashOtp(code),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      metadata: input.metadata,
    },
  });

  const channels: string[] = [];
  const deliveryErrors: string[] = [];

  // Phone SMS via MSG91 (needs AUTH_KEY + OTP_TEMPLATE_ID for real India SMS)
  if (isMsg91Enabled()) {
    const sms = await sendOtpSms({ mobile10: mobile, otp: code });
    if (sms.ok) {
      channels.push("sms");
    } else {
      // skipped (no template) or hard failure — surface for client/debug
      deliveryErrors.push(sms.error || "SMS send failed");
      if (!sms.skipped) {
        console.error("[OTP] SMS delivery failed", sms.error);
      } else {
        console.warn("[OTP] SMS skipped:", sms.error);
      }
    }
  }

  // Email via Resend (when key + email present)
  if (email && isResendEnabled()) {
    const mail = await sendOtpEmail({
      to: email,
      otp: code,
      purpose: String(input.purpose),
    });
    if (mail.ok) {
      channels.push("email");
    } else if (!mail.skipped) {
      deliveryErrors.push(mail.error || "Email send failed");
      console.error("[OTP] Email delivery failed", mail.error);
    }
  }

  const isDev = process.env.STAGE === "development" || process.env.STAGE !== "production";
  if (isDev || channels.length === 0) {
    console.info(
      `[OTP] mobile=${mobile} email=${email ?? "-"} purpose=${input.purpose} code=${code} channels=${channels.join(",") || "none"}`
    );
  }

  // In production, at least one channel must succeed
  if (process.env.STAGE === "production" && channels.length === 0) {
    throw ApiError.badRequest(
      deliveryErrors[0] ||
        "Could not send OTP. Configure MSG91 (SMS) or Resend (email), and ensure DLT/template if using SMS."
    );
  }

  return {
    challengeId: challenge.id,
    expiresAt: challenge.expiresAt,
    resendAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    channels,
    // Dev-only convenience when SMS/email may not be fully configured yet
    debugOtp:
      process.env.STAGE === "development" || channels.length === 0 ? code : undefined,
    deliveryWarning:
      channels.length === 0
        ? deliveryErrors[0] ||
          "OTP generated but not delivered — check MSG91 template/DLT or Resend domain"
        : undefined,
  };
}

export async function verifyOtp(input: {
  mobile: string;
  code: string;
  purpose: OtpPurpose;
  challengeId?: string;
}) {
  const mobile = normalizeMobile(input.mobile);
  const code = input.code.trim();
  if (!/^\d{6}$/.test(code)) {
    throw ApiError.badRequest("OTP must be a 6-digit code");
  }

  const challenge = input.challengeId
    ? await prisma.otpChallenge.findUnique({ where: { id: input.challengeId } })
    : await prisma.otpChallenge.findFirst({
        where: { mobile, purpose: input.purpose, verifiedAt: null },
        orderBy: { createdAt: "desc" },
      });

  if (!challenge || challenge.mobile !== mobile || challenge.purpose !== input.purpose) {
    throw ApiError.badRequest("Invalid or expired OTP");
  }
  if (challenge.verifiedAt) {
    throw ApiError.badRequest("OTP already used");
  }
  if (challenge.expiresAt.getTime() < Date.now()) {
    throw ApiError.badRequest("OTP expired. Request a new one.");
  }
  if (challenge.attempts >= challenge.maxAttempts) {
    throw ApiError.badRequest("Too many invalid attempts. Request a new OTP.");
  }

  if (challenge.codeHash !== hashOtp(code)) {
    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    throw ApiError.badRequest("Incorrect OTP");
  }

  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { verifiedAt: new Date() },
  });

  const otpToken = jwt.sign(
    {
      typ: "otp_verified",
      mobile,
      purpose: input.purpose,
      challengeId: challenge.id,
      email: challenge.email,
    },
    jwtSecret,
    { expiresIn: OTP_TOKEN_TTL }
  );

  return { otpToken, mobile, challengeId: challenge.id };
}

export function assertOtpToken(input: {
  otpToken: string;
  mobile: string;
  purpose: OtpPurpose;
}) {
  try {
    const payload = jwt.verify(input.otpToken, jwtSecret) as {
      typ?: string;
      mobile?: string;
      purpose?: OtpPurpose;
    };
    const mobile = normalizeMobile(input.mobile);
    if (
      payload.typ !== "otp_verified" ||
      payload.mobile !== mobile ||
      payload.purpose !== input.purpose
    ) {
      throw ApiError.unauthorized("OTP verification required");
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw ApiError.unauthorized("OTP verification expired. Verify again.");
  }
}
