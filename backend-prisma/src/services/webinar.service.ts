import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import {
  AttendanceSource,
  OtpPurpose,
  PublicProgramEnrollmentStatus,
  UserRole,
  WebinarRegistrationStatus,
  WebinarStatus,
  type Prisma,
} from "@prisma/client";
import { jwtSecret } from "../config/env.js";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";
import { assertOtpToken, normalizeMobile } from "./otp.service.js";
import { creditLockedWallet, unlockWalletCredits } from "./wallet.service.js";

const ACTIVE_PAID_STATUSES: WebinarRegistrationStatus[] = [
  WebinarRegistrationStatus.PAID,
  WebinarRegistrationStatus.ATTENDED,
  WebinarRegistrationStatus.CREDITS_UNLOCKED,
];

const RESUMABLE_STATUSES: WebinarRegistrationStatus[] = [
  WebinarRegistrationStatus.PENDING_OTP,
  WebinarRegistrationStatus.OTP_VERIFIED,
  WebinarRegistrationStatus.PENDING_PAYMENT,
];

function publicWebinarSelect() {
  return {
    id: true,
    slug: true,
    title: true,
    subtitle: true,
    description: true,
    startsAt: true,
    durationMinutes: true,
    priceInr: true,
    currency: true,
    capacity: true,
    status: true,
    minAttendanceMinutes: true,
    speakerName: true,
    speakerTitle: true,
    speakerBio: true,
    speakerImageUrl: true,
    heroImageUrl: true,
    whatYoullLearn: true,
    whyAttend: true,
    agenda: true,
    faqs: true,
  } satisfies Prisma.WebinarSelect;
}

function generateRegistrationCode() {
  return `SKY-WEB-${crypto.randomInt(100000, 999999)}`;
}

export async function listPublishedWebinars() {
  return prisma.webinar.findMany({
    where: {
      status: {
        in: [WebinarStatus.PUBLISHED, WebinarStatus.LIVE, WebinarStatus.COMPLETED],
      },
    },
    orderBy: { startsAt: "asc" },
    select: publicWebinarSelect(),
  });
}

/**
 * DEV ONLY: wipe webinar registration (+ OTP) so you can re-test the funnel.
 * Optionally delete the OPEN_STUDENT user + wallet created for that email/mobile.
 */
export async function devResetRegistration(input: {
  email?: string;
  mobile?: string;
  webinarSlug?: string;
  deleteUser?: boolean;
}) {
  if (process.env.STAGE === "production") {
    throw ApiError.forbidden("Not available in production");
  }

  const email = input.email?.trim().toLowerCase();
  const mobile = input.mobile ? normalizeMobile(input.mobile) : undefined;
  if (!email && !mobile) {
    throw ApiError.badRequest("Provide email and/or mobile");
  }

  let webinarId: string | undefined;
  if (input.webinarSlug) {
    const w = await prisma.webinar.findUnique({ where: { slug: input.webinarSlug } });
    if (!w) throw ApiError.notFound("Webinar not found");
    webinarId = w.id;
  }

  const regs = await prisma.webinarRegistration.findMany({
    where: {
      ...(webinarId ? { webinarId } : {}),
      OR: [
        ...(email ? [{ email }] : []),
        ...(mobile ? [{ mobile }] : []),
      ],
    },
  });

  const userIds = [
    ...new Set(regs.map((r) => r.userId).filter(Boolean) as string[]),
  ];

  // Also find open student by email/phone even if no registration
  if (input.deleteUser) {
    const extraUsers = await prisma.user.findMany({
      where: {
        role: UserRole.OPEN_STUDENT,
        OR: [
          ...(email ? [{ email }] : []),
          ...(mobile ? [{ phone: mobile }] : []),
        ],
      },
      select: { id: true },
    });
    for (const u of extraUsers) {
      if (!userIds.includes(u.id)) userIds.push(u.id);
    }
  }

  const deletedRegs = await prisma.webinarRegistration.deleteMany({
    where: { id: { in: regs.map((r) => r.id) } },
  });

  let deletedOtps = 0;
  if (mobile) {
    const otp = await prisma.otpChallenge.deleteMany({
      where: { mobile },
    });
    deletedOtps = otp.count;
  }
  if (email) {
    const otpEmail = await prisma.otpChallenge.deleteMany({
      where: { email },
    });
    deletedOtps += otpEmail.count;
  }

  let deletedUsers = 0;
  let deletedWallets = 0;
  if (input.deleteUser !== false) {
    // default true in dev helper for continuous testing
    for (const uid of userIds) {
      const user = await prisma.user.findUnique({ where: { id: uid } });
      if (!user || user.role !== UserRole.OPEN_STUDENT) continue;
      const w = await prisma.wallet.findUnique({ where: { userId: uid } });
      if (w) {
        await prisma.walletLedger.deleteMany({ where: { walletId: w.id } });
        await prisma.wallet.delete({ where: { id: w.id } });
        deletedWallets += 1;
      }
      await prisma.user.delete({ where: { id: uid } });
      deletedUsers += 1;
    }
  }

  return {
    deletedRegistrations: deletedRegs.count,
    deletedOtps,
    deletedUsers,
    deletedWallets,
    registrationIds: regs.map((r) => r.id),
  };
}

export async function getPublicWebinarBySlug(slug: string) {
  const webinar = await prisma.webinar.findFirst({
    where: {
      slug,
      status: {
        in: [WebinarStatus.PUBLISHED, WebinarStatus.LIVE, WebinarStatus.COMPLETED],
      },
    },
    select: {
      ...publicWebinarSelect(),
      _count: {
        select: {
          registrations: {
            where: { status: { in: ACTIVE_PAID_STATUSES } },
          },
        },
      },
    },
  });
  if (!webinar) {
    throw ApiError.notFound("Webinar not found");
  }
  const { _count, ...rest } = webinar;
  return {
    ...rest,
    paidSeats: _count.registrations,
    // Zoom join URL is only exposed after payment via registration endpoint
  };
}

export async function checkDuplicateRegistration(input: {
  slug: string;
  email: string;
  mobile: string;
}) {
  const webinar = await prisma.webinar.findUnique({ where: { slug: input.slug } });
  if (!webinar) {
    throw ApiError.notFound("Webinar not found");
  }

  const email = input.email.trim().toLowerCase();
  const mobile = normalizeMobile(input.mobile);

  const [existingEmail, existingMobile] = await Promise.all([
    prisma.webinarRegistration.findUnique({
      where: { webinarId_email: { webinarId: webinar.id, email } },
    }),
    prisma.webinarRegistration.findUnique({
      where: { webinarId_mobile: { webinarId: webinar.id, mobile } },
    }),
  ]);

  if (existingMobile && existingMobile.email !== email) {
    return {
      available: false as const,
      reason: "MOBILE_ALREADY_REGISTERED",
      message:
        "This mobile number is already registered for this webinar with another email",
      status: existingMobile.status,
    };
  }

  const existing = existingEmail || existingMobile;

  if (!existing) {
    return { available: true as const, webinarId: webinar.id };
  }

  if (ACTIVE_PAID_STATUSES.includes(existing.status)) {
    return {
      available: false as const,
      reason: "ALREADY_REGISTERED",
      message: "You are already registered and paid for this webinar",
      registrationCode: existing.registrationCode,
      status: existing.status,
      registrationId: existing.id,
      fullName: existing.fullName,
      email: existing.email,
      collegeName: existing.collegeName,
    };
  }

  if (RESUMABLE_STATUSES.includes(existing.status)) {
    return {
      available: true as const,
      resumable: true as const,
      registrationId: existing.id,
      registrationCode: existing.registrationCode,
      status: existing.status,
      webinarId: webinar.id,
      // Prefill so client can skip re-entry / jump to payment when complete
      fullName: existing.fullName,
      email: existing.email,
      mobile: existing.mobile,
      collegeName: existing.collegeName,
      graduationYear: existing.graduationYear,
      currentStatus: existing.currentStatus,
      needsPayment: existing.status === WebinarRegistrationStatus.PENDING_PAYMENT
        || existing.status === WebinarRegistrationStatus.OTP_VERIFIED
        || existing.status === WebinarRegistrationStatus.PENDING_OTP,
    };
  }

  return {
    available: false as const,
    reason: "BLOCKED",
    message: "Registration not available for this email/mobile",
    status: existing.status,
  };
}

/**
 * Resolve access for a signed-in open learner (or email/mobile) on a webinar.
 * Used when opening the registration modal so paid users skip re-register,
 * and pending users go straight to payment.
 */
export async function resolveWebinarRegistrationAccess(input: {
  slug: string;
  userId?: string;
  email?: string;
  mobile?: string;
}) {
  const webinar = await prisma.webinar.findUnique({ where: { slug: input.slug } });
  if (!webinar) {
    throw ApiError.notFound("Webinar not found");
  }

  const email = input.email?.trim().toLowerCase() || undefined;
  const mobile = input.mobile ? normalizeMobile(input.mobile) : undefined;

  let userProfile: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  } | null = null;

  if (input.userId) {
    const u = await prisma.user.findUnique({
      where: { id: input.userId },
      select: { id: true, name: true, email: true, phone: true, role: true },
    });
    if (u && u.role === UserRole.OPEN_STUDENT) {
      userProfile = {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
      };
    }
  }

  const orFilters: Prisma.WebinarRegistrationWhereInput[] = [];
  if (input.userId) orFilters.push({ userId: input.userId });
  if (email) orFilters.push({ email });
  if (mobile) orFilters.push({ mobile });

  let registration = orFilters.length
    ? await prisma.webinarRegistration.findFirst({
        where: {
          webinarId: webinar.id,
          OR: orFilters,
        },
        orderBy: { updatedAt: "desc" },
      })
    : null;

  // Fallback: user email match if not found via userId
  if (!registration && userProfile?.email) {
    registration = await prisma.webinarRegistration.findUnique({
      where: {
        webinarId_email: {
          webinarId: webinar.id,
          email: userProfile.email.toLowerCase(),
        },
      },
    });
  }

  if (!registration) {
    return {
      state: "new" as const,
      webinarId: webinar.id,
      priceInr: webinar.priceInr,
      prefill: userProfile
        ? {
            fullName: userProfile.name,
            email: userProfile.email,
            mobile: userProfile.phone || "",
            collegeName: "",
            graduationYear: "2026",
            currentStatus: "Student",
          }
        : null,
    };
  }

  if (ACTIVE_PAID_STATUSES.includes(registration.status)) {
    return {
      state: "paid" as const,
      webinarId: webinar.id,
      priceInr: webinar.priceInr,
      registrationId: registration.id,
      registrationCode: registration.registrationCode,
      status: registration.status,
      fullName: registration.fullName,
      email: registration.email,
      collegeName: registration.collegeName,
    };
  }

  if (RESUMABLE_STATUSES.includes(registration.status)) {
    const detailsComplete = Boolean(
      registration.fullName?.trim() &&
        registration.email?.trim() &&
        registration.mobile?.trim() &&
        registration.collegeName?.trim() &&
        registration.graduationYear?.trim() &&
        registration.currentStatus?.trim()
    );
    return {
      state: "resume_payment" as const,
      webinarId: webinar.id,
      priceInr: webinar.priceInr,
      registrationId: registration.id,
      registrationCode: registration.registrationCode,
      status: registration.status,
      detailsComplete,
      prefill: {
        fullName: registration.fullName || userProfile?.name || "",
        email: registration.email || userProfile?.email || "",
        mobile: registration.mobile || userProfile?.phone || "",
        collegeName: registration.collegeName || "",
        graduationYear: registration.graduationYear || "2026",
        currentStatus: registration.currentStatus || "Student",
      },
    };
  }

  return {
    state: "blocked" as const,
    status: registration.status,
    message: "Registration is not available for this account on this webinar",
  };
}

export async function createOrResumeRegistration(input: {
  slug: string;
  fullName: string;
  email: string;
  mobile: string;
  collegeName: string;
  graduationYear: string;
  currentStatus: string;
  otpToken?: string;
  /** Password for email signup; optional when authenticatedUserId (Google) is set */
  password?: string;
  /** Already signed-in open learner (e.g. Google) — skip password create */
  authenticatedUserId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}) {
  const webinar = await prisma.webinar.findUnique({ where: { slug: input.slug } });
  if (!webinar) {
    throw ApiError.notFound("Webinar not found");
  }
  if (
    webinar.status !== WebinarStatus.PUBLISHED &&
    webinar.status !== WebinarStatus.LIVE
  ) {
    throw ApiError.badRequest("This webinar is not open for registration");
  }

  const email = input.email.trim().toLowerCase();
  const mobile = normalizeMobile(input.mobile);
  if (!input.authenticatedUserId) {
    if (!input.otpToken) {
      throw ApiError.badRequest("OTP verification is required");
    }
    assertOtpToken({
      otpToken: input.otpToken,
      mobile,
      purpose: OtpPurpose.WEBINAR_REGISTER,
    });
  }

  const [existingEmail, existingMobile] = await Promise.all([
    prisma.webinarRegistration.findUnique({
      where: { webinarId_email: { webinarId: webinar.id, email } },
    }),
    prisma.webinarRegistration.findUnique({
      where: { webinarId_mobile: { webinarId: webinar.id, mobile } },
    }),
  ]);

  if (existingMobile && existingMobile.email !== email) {
    throw ApiError.conflict(
      "This mobile number is already registered for this webinar with another email",
      { reason: "MOBILE_ALREADY_REGISTERED", field: "mobile" },
    );
  }

  if (existingEmail && existingMobile && existingEmail.id !== existingMobile.id) {
    throw ApiError.conflict(
      "Email and mobile number belong to different webinar registrations",
      { reason: "REGISTRATION_IDENTITY_CONFLICT" },
    );
  }

  const existing = existingEmail || existingMobile;

  if (existing && ACTIVE_PAID_STATUSES.includes(existing.status)) {
    throw ApiError.conflict("Already registered for this webinar", {
      registrationCode: existing.registrationCode,
      status: existing.status,
    });
  }

  let user: { id: string };

  if (input.authenticatedUserId) {
    const authUser = await prisma.user.findUnique({
      where: { id: input.authenticatedUserId },
    });
    if (!authUser || authUser.role !== UserRole.OPEN_STUDENT) {
      throw ApiError.unauthorized("Invalid session for webinar registration");
    }
    if (authUser.email.toLowerCase() !== email) {
      throw ApiError.badRequest("Email must match your signed-in Google account");
    }
    // Update phone if missing
    if (!authUser.phone || authUser.phone !== mobile) {
      await prisma.user.update({
        where: { id: authUser.id },
        data: {
          phone: mobile,
          name: input.fullName.trim() || authUser.name,
        },
      });
    }
    user = { id: authUser.id };
  } else {
    if (!input.password || input.password.length < 8) {
      throw ApiError.badRequest("Password must be at least 8 characters");
    }
    // Create / update open-learner account with password now (before payment)
    const ensured = await ensureOpenStudentUser({
      fullName: input.fullName,
      email,
      mobile,
      password: input.password,
    });
    user = ensured.user;
  }

  if (existing && RESUMABLE_STATUSES.includes(existing.status)) {
    const updated = await prisma.webinarRegistration.update({
      where: { id: existing.id },
      data: {
        userId: user.id,
        fullName: input.fullName.trim(),
        email,
        mobile,
        collegeName: input.collegeName.trim(),
        graduationYear: input.graduationYear,
        currentStatus: input.currentStatus,
        status: WebinarRegistrationStatus.PENDING_PAYMENT,
        otpVerifiedAt: existing.otpVerifiedAt ?? new Date(),
        amountInr: webinar.priceInr,
        utmSource: input.utmSource,
        utmMedium: input.utmMedium,
        utmCampaign: input.utmCampaign,
      },
    });
    return {
      registration: updated,
      webinar: {
        id: webinar.id,
        slug: webinar.slug,
        title: webinar.title,
        priceInr: webinar.priceInr,
        startsAt: webinar.startsAt,
      },
    };
  }

  if (existing) {
    throw ApiError.conflict("Registration not available for this email or mobile");
  }

  let registrationCode = generateRegistrationCode();
  for (let i = 0; i < 5; i++) {
    const clash = await prisma.webinarRegistration.findUnique({
      where: { registrationCode },
    });
    if (!clash) break;
    registrationCode = generateRegistrationCode();
  }

  const registration = await prisma.webinarRegistration.create({
    data: {
      webinarId: webinar.id,
      userId: user.id,
      registrationCode,
      fullName: input.fullName.trim(),
      email,
      mobile,
      collegeName: input.collegeName.trim(),
      graduationYear: input.graduationYear,
      currentStatus: input.currentStatus,
      status: WebinarRegistrationStatus.PENDING_PAYMENT,
      otpVerifiedAt: new Date(),
      amountInr: webinar.priceInr,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
    },
  });

  return {
    registration,
    webinar: {
      id: webinar.id,
      slug: webinar.slug,
      title: webinar.title,
      priceInr: webinar.priceInr,
      startsAt: webinar.startsAt,
    },
  };
}

async function ensureOpenStudentUser(input: {
  fullName: string;
  email: string;
  mobile: string;
  /** If provided, set/update password so user can /login later */
  password?: string;
}): Promise<{ user: { id: string }; isNewUser: boolean; hasPassword: boolean }> {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Keep college LMS accounts separate from consumer webinar / open-learner accounts.
    if (existing.role !== UserRole.OPEN_STUDENT) {
      throw ApiError.conflict(
        "This email is already used for a college LMS account. Use a different email for webinar registration, or sign in as that user from the LMS login.",
        { field: "email", role: existing.role }
      );
    }
    const data: { phone?: string; password?: string; name?: string } = {};
    if (!existing.phone) data.phone = input.mobile;
    if (input.password && input.password.length >= 8) {
      data.password = await bcrypt.hash(input.password, 10);
    }
    if (Object.keys(data).length > 0) {
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data,
      });
      return {
        user: updated,
        isNewUser: false,
        hasPassword: Boolean(input.password) || true,
      };
    }
    return { user: existing, isNewUser: false, hasPassword: true };
  }

  const passwordPlain =
    input.password && input.password.length >= 8
      ? input.password
      : crypto.randomBytes(24).toString("hex");
  const passwordHash = await bcrypt.hash(passwordPlain, 10);
  const created = await prisma.user.create({
    data: {
      name: input.fullName.trim(),
      email,
      password: passwordHash,
      role: UserRole.OPEN_STUDENT,
      phone: input.mobile,
      organizationId: null,
      batchId: null,
    },
  });
  return {
    user: created,
    isNewUser: true,
    hasPassword: Boolean(input.password && input.password.length >= 8),
  };
}

async function issueSessionForUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });
  if (!user) {
    throw ApiError.notFound("User not found");
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      organizationId: user.organizationId,
    },
    jwtSecret,
    { expiresIn: "7d" }
  );

  const { password: _password, ...safeUser } = user;
  return { token, user: safeUser };
}

/** Called after successful payment (webhook or mock confirm). */
export async function fulfillWebinarPayment(input: {
  registrationId: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  razorpaySignature?: string | null;
  provider?: string;
  rawPayload?: unknown;
}) {
  const registration = await prisma.webinarRegistration.findUnique({
    where: { id: input.registrationId },
    include: { webinar: true },
  });
  if (!registration) {
    throw ApiError.notFound("Registration not found");
  }
  if (ACTIVE_PAID_STATUSES.includes(registration.status)) {
    const ensured = registration.userId
      ? { user: { id: registration.userId }, isNewUser: false }
      : await ensureOpenStudentUser({
          fullName: registration.fullName,
          email: registration.email,
          mobile: registration.mobile,
        });
    const userId = ensured.user.id;
    if (!registration.userId) {
      await prisma.webinarRegistration.update({
        where: { id: registration.id },
        data: { userId },
      });
    }
    const session = await issueSessionForUser(userId);
    return {
      registration,
      alreadyPaid: true as const,
      userId,
      // Existing paid user likely already set a password; don't force again.
      needsPassword: false,
      ...session,
    };
  }

  // Prefer user linked at registration (already has password from form)
  const { user } = registration.userId
    ? { user: { id: registration.userId } }
    : await ensureOpenStudentUser({
        fullName: registration.fullName,
        email: registration.email,
        mobile: registration.mobile,
      });

  const updated = await prisma.$transaction(async (tx) => {
    const reg = await tx.webinarRegistration.update({
      where: { id: registration.id },
      data: {
        userId: user.id,
        status: WebinarRegistrationStatus.PAID,
        paidAt: new Date(),
        razorpayOrderId: input.razorpayOrderId ?? registration.razorpayOrderId,
      },
    });

    await tx.webinarPayment.updateMany({
      where: {
        registrationId: registration.id,
        status: "INITIATED",
      },
      data: {
        status: "SUCCESS",
        paidAt: new Date(),
        razorpayPaymentId: input.razorpayPaymentId ?? undefined,
        razorpaySignature: input.razorpaySignature ?? undefined,
        provider: input.provider ?? "razorpay",
        rawPayload: input.rawPayload as Prisma.InputJsonValue | undefined,
      },
    });

    return reg;
  });

  await creditLockedWallet({
    userId: user.id,
    amount: registration.amountInr,
    referenceType: "WEBINAR_REGISTRATION",
    referenceId: registration.id,
    note: `Locked ₹${registration.amountInr} credits for ${registration.webinar.title}`,
  });

  const session = await issueSessionForUser(user.id);
  return {
    registration: updated,
    alreadyPaid: false as const,
    userId: user.id,
    // Password was collected on registration form — no second password step.
    needsPassword: false,
    ...session,
  };
}

export async function getRegistrationJoinAccess(input: {
  registrationId: string;
  userId: string;
  email?: string | null;
}) {
  const email = input.email?.trim().toLowerCase() || undefined;
  const registration = await prisma.webinarRegistration.findFirst({
    where: {
      id: input.registrationId,
      OR: [
        { userId: input.userId },
        ...(email ? [{ email }] : []),
      ],
    },
    include: {
      webinar: true,
      attendance: true,
    },
  });
  if (!registration) {
    throw ApiError.notFound("Registration not found");
  }
  if (!ACTIVE_PAID_STATUSES.includes(registration.status)) {
    throw ApiError.forbidden("Payment required before joining the webinar");
  }

  return {
    registrationCode: registration.registrationCode,
    status: registration.status,
    zoomJoinUrl: registration.webinar.zoomJoinUrl,
    zoomMeetingId: registration.webinar.zoomMeetingId,
    zoomPasscode: registration.webinar.zoomPasscode,
    startsAt: registration.webinar.startsAt,
    title: registration.webinar.title,
    minAttendanceMinutes: registration.webinar.minAttendanceMinutes,
    attendance: registration.attendance,
  };
}

export async function markAttendance(input: {
  registrationId: string;
  durationSeconds: number;
  source?: AttendanceSource;
  markedById?: string;
  notes?: string;
  zoomUserName?: string;
  zoomEmail?: string;
  joinedAt?: Date;
  leftAt?: Date;
  force?: boolean;
}) {
  const registration = await prisma.webinarRegistration.findUnique({
    where: { id: input.registrationId },
    include: { webinar: true },
  });
  if (!registration) {
    throw ApiError.notFound("Registration not found");
  }
  if (
    registration.status !== WebinarRegistrationStatus.PAID &&
    registration.status !== WebinarRegistrationStatus.ATTENDED &&
    registration.status !== WebinarRegistrationStatus.CREDITS_UNLOCKED
  ) {
    throw ApiError.badRequest("Only paid registrations can be marked attended");
  }

  const minSeconds = registration.webinar.minAttendanceMinutes * 60;
  const qualifies =
    input.force === true || input.durationSeconds >= minSeconds;

  const attendance = await prisma.webinarAttendance.upsert({
    where: { registrationId: registration.id },
    create: {
      registrationId: registration.id,
      durationSeconds: input.durationSeconds,
      qualifies,
      source: input.source ?? AttendanceSource.MANUAL,
      markedById: input.markedById,
      notes: input.notes,
      zoomUserName: input.zoomUserName,
      zoomEmail: input.zoomEmail,
      joinedAt: input.joinedAt,
      leftAt: input.leftAt,
    },
    update: {
      durationSeconds: input.durationSeconds,
      qualifies,
      source: input.source ?? AttendanceSource.MANUAL,
      markedById: input.markedById,
      notes: input.notes,
      zoomUserName: input.zoomUserName,
      zoomEmail: input.zoomEmail,
      joinedAt: input.joinedAt,
      leftAt: input.leftAt,
    },
  });

  if (!qualifies) {
    return {
      attendance,
      unlocked: false,
      message: `Duration below minimum (${registration.webinar.minAttendanceMinutes} min)`,
    };
  }

  if (!registration.userId) {
    throw ApiError.badRequest("Registration has no linked user wallet");
  }

  if (registration.status !== WebinarRegistrationStatus.CREDITS_UNLOCKED) {
    await unlockWalletCredits({
      userId: registration.userId,
      amount: registration.amountInr,
      referenceType: "WEBINAR_ATTENDANCE",
      referenceId: registration.id,
    });

    await prisma.webinarRegistration.update({
      where: { id: registration.id },
      data: {
        status: WebinarRegistrationStatus.CREDITS_UNLOCKED,
        attendedAt: registration.attendedAt ?? new Date(),
        creditsUnlockedAt: new Date(),
      },
    });
  }

  return {
    attendance,
    unlocked: true,
    message: "Attendance qualified — wallet credits unlocked",
  };
}

// ─── Admin ───────────────────────────────────────────────────

export async function adminListWebinars() {
  return prisma.webinar.findMany({
    orderBy: { startsAt: "desc" },
    include: {
      _count: { select: { registrations: true } },
    },
  });
}

export async function adminGetWebinar(id: string) {
  const webinar = await prisma.webinar.findUnique({
    where: { id },
    include: {
      registrations: {
        orderBy: { createdAt: "desc" },
        include: {
          attendance: true,
          payments: { orderBy: { createdAt: "desc" }, take: 3 },
        },
      },
    },
  });
  if (!webinar) throw ApiError.notFound("Webinar not found");
  return webinar;
}

export async function adminCreateWebinar(
  input: Prisma.WebinarCreateInput,
  createdById?: string
) {
  return prisma.webinar.create({
    data: {
      ...input,
      createdBy: createdById ? { connect: { id: createdById } } : undefined,
    },
  });
}

export async function adminUpdateWebinar(
  id: string,
  input: Prisma.WebinarUpdateInput
) {
  const existing = await prisma.webinar.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Webinar not found");
  return prisma.webinar.update({ where: { id }, data: input });
}

export async function adminDeleteWebinar(id: string) {
  const existing = await prisma.webinar.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound("Webinar not found");
  await prisma.webinar.delete({ where: { id } });
  return { id };
}

export async function adminListRegistrations(webinarId: string) {
  return prisma.webinarRegistration.findMany({
    where: { webinarId },
    orderBy: { createdAt: "desc" },
    include: {
      attendance: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

/** Learner: webinars this user registered for (by userId or email match). */
export async function listMyWebinarRegistrations(input: {
  userId: string;
  email?: string | null;
}) {
  const email = input.email?.trim().toLowerCase() || undefined;
  const rows = await prisma.webinarRegistration.findMany({
    where: {
      OR: [
        { userId: input.userId },
        ...(email ? [{ email }] : []),
      ],
      status: {
        in: [
          WebinarRegistrationStatus.PENDING_PAYMENT,
          WebinarRegistrationStatus.PAID,
          WebinarRegistrationStatus.ATTENDED,
          WebinarRegistrationStatus.CREDITS_UNLOCKED,
        ],
      },
    },
    orderBy: { createdAt: "desc" },
    include: {
      webinar: {
        select: {
          ...publicWebinarSelect(),
          zoomJoinUrl: true,
          zoomMeetingId: true,
          zoomPasscode: true,
        },
      },
      attendance: true,
      payments: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  // Never expose Zoom join credentials until the webinar is paid/unlocked
  return rows.map((row) => {
    const unlocked = ACTIVE_PAID_STATUSES.includes(row.status);
    return {
      ...row,
      accessUnlocked: unlocked,
      webinar: row.webinar
        ? {
            ...row.webinar,
            zoomJoinUrl: unlocked ? row.webinar.zoomJoinUrl : null,
            zoomMeetingId: unlocked ? row.webinar.zoomMeetingId : null,
            zoomPasscode: unlocked ? row.webinar.zoomPasscode : null,
          }
        : row.webinar,
    };
  });
}

/** Learner purchase history across webinars and public programs. */
export async function listMyPurchases(input: {
  userId: string;
  email?: string | null;
}) {
  const [regs, programEnrollments] = await Promise.all([
    listMyWebinarRegistrations(input),
    prisma.publicProgramEnrollment.findMany({
      where: {
        userId: input.userId,
        status: PublicProgramEnrollmentStatus.PAID,
      },
      orderBy: { purchasedAt: "desc" },
      include: {
        program: { select: { slug: true, title: true } },
      },
    }),
  ]);

  const webinarPurchases = regs
    .filter(
      (r) =>
        Boolean(r.paidAt) ||
        r.payments.some((p) => p.status === "SUCCESS") ||
        ACTIVE_PAID_STATUSES.includes(r.status)
    )
    .map((r) => {
      const payment = r.payments[0];
      return {
        id: r.id,
        type: "webinar" as const,
        title: r.webinar.title || "Webinar",
        amountInr: r.amountInr,
        status: r.status,
        paidAt: r.paidAt || payment?.paidAt || r.createdAt,
        reference: r.registrationCode,
        webinarSlug: r.webinar.slug,
      };
    });

  const programPurchases = programEnrollments.map((enrollment) => ({
    id: enrollment.id,
    type: "program" as const,
    title: enrollment.program.title,
    amountInr: enrollment.amountInr,
    status: enrollment.status,
    paidAt: enrollment.purchasedAt || enrollment.createdAt,
    reference: enrollment.planName || "Program purchase",
    programSlug: enrollment.program.slug,
  }));

  return [...webinarPurchases, ...programPurchases].sort(
    (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
  );
}
