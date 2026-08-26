import { randomBytes } from "node:crypto";
import {
  WalletEarnKind,
  WalletRewardKey,
  WalletReviewStatus,
  WalletTxnType,
} from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";
import { sendMail } from "../lib/mail.js";
import {
  AI_PROMPT_CHEATSHEET,
  DIGITAL_MARKETING_EBOOK,
} from "../lib/wallet-content.js";
import {
  earnCreditsFor,
  rewardByKey,
  WALLET_EARN_ACTIONS,
  WALLET_REWARDS,
} from "../lib/wallet-catalog.js";
import { getOrCreateWallet, unlockWalletCredits } from "./wallet.service.js";

function publicAppOrigin() {
  return (
    process.env.PUBLIC_APP_URL?.trim() ||
    process.env.CLIENT_URL?.split(",")[0]?.trim() ||
    "http://localhost:3001"
  );
}

function mentorMeetingUrl() {
  return process.env.MENTOR_MEETING_URL?.trim() || "https://meet.google.com/skylent-mentor";
}

export async function ensureReferralCode(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { referralCode: true },
  });
  if (user?.referralCode) return user.referralCode;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomBytes(4).toString("hex");
    try {
      await prisma.user.update({
        where: { id: userId },
        data: { referralCode: code },
      });
      return code;
    } catch {
      // unique clash — try again
    }
  }
  throw ApiError.badRequest("Could not create a referral code");
}

async function ensureDefaultMentorSlots() {
  const openCount = await prisma.mentorSlot.count({
    where: { isPublished: true, bookedById: null, startsAt: { gt: new Date() } },
  });
  if (openCount > 0) return;

  const meetingUrl = mentorMeetingUrl();
  const now = new Date();
  for (let week = 1; week <= 3; week += 1) {
    const startsAt = nextFridayAt(now, week, 17, 0);
    await prisma.mentorSlot.create({
      data: {
        startsAt,
        durationMinutes: 30,
        meetingUrl,
        isPublished: true,
      },
    });
  }
}

function nextFridayAt(from: Date, weeksAhead: number, hourIst: number, minute: number) {
  const utc = new Date(from.getTime());
  const istOffsetMin = 5 * 60 + 30;
  const ist = new Date(utc.getTime() + istOffsetMin * 60 * 1000);
  const day = ist.getUTCDay();
  const daysUntilFriday = (5 - day + 7) % 7 || 7;
  ist.setUTCDate(ist.getUTCDate() + daysUntilFriday + (weeksAhead - 1) * 7);
  ist.setUTCHours(hourIst, minute, 0, 0);
  return new Date(ist.getTime() - istOffsetMin * 60 * 1000);
}

export async function applyReferralCode(userId: string, rawCode?: string | null) {
  const code = rawCode?.trim().toLowerCase();
  if (!code) return;

  const referrer = await prisma.user.findFirst({
    where: { referralCode: { equals: code, mode: "insensitive" } },
    select: { id: true },
  });
  if (!referrer || referrer.id === userId) return;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { referredByUserId: true, name: true, email: true },
  });
  if (!user || user.referredByUserId) return;

  await prisma.user.update({
    where: { id: userId },
    data: { referredByUserId: referrer.id },
  });

  const existing = await prisma.walletEarnClaim.findFirst({
    where: {
      userId: referrer.id,
      kind: WalletEarnKind.REFERRAL,
      note: { contains: user.email },
    },
  });
  if (existing) return;

  await prisma.walletEarnClaim.create({
    data: {
      userId: referrer.id,
      kind: WalletEarnKind.REFERRAL,
      note: `${user.name} joined with your link (${user.email})`,
      credits: earnCreditsFor(WalletEarnKind.REFERRAL),
      status: WalletReviewStatus.PENDING,
    },
  });
}

/** If a paid webinar has already started and credits are still locked, release them. */
export async function releaseDueLockedCredits(userId: string) {
  const due = await prisma.webinarRegistration.findMany({
    where: {
      userId,
      paidAt: { not: null },
      creditsUnlockedAt: null,
      webinar: { startsAt: { lte: new Date() } },
    },
    select: {
      id: true,
      amountInr: true,
      webinar: { select: { title: true } },
    },
  });

  for (const row of due) {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    const amount = Math.min(row.amountInr, wallet?.lockedCredits ?? 0);
    if (amount > 0) {
      await unlockWalletCredits({
        userId,
        amount,
        referenceType: "webinar",
        referenceId: row.id,
        note: `Credits unlocked after ${row.webinar.title}`,
      });
    }
    await prisma.webinarRegistration.update({
      where: { id: row.id },
      data: { creditsUnlockedAt: new Date() },
    });
  }
}

export async function getWalletDashboard(userId: string) {
  await ensureDefaultMentorSlots();
  await releaseDueLockedCredits(userId);
  const wallet = await getOrCreateWallet(userId);
  const referralCode = await ensureReferralCode(userId);

  const [ledger, redemptions, claims, resumeReview, resumeProfile, mentorBooking, openSlots, user] =
    await Promise.all([
      prisma.walletLedger.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.walletRedemption.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.walletEarnClaim.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.resumeReviewRequest.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          fileName: true,
          status: true,
          expertNote: true,
          createdAt: true,
          reviewedAt: true,
        },
      }),
      prisma.resumeProfile.findUnique({
        where: { userId },
        select: { data: true, updatedAt: true },
      }),
      prisma.mentorSlot.findFirst({
        where: { bookedById: userId, startsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
      }),
      prisma.mentorSlot.findMany({
        where: { isPublished: true, bookedById: null, startsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 12,
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      }),
    ]);

  const unlockedKeys = new Set(redemptions.map((row) => row.rewardKey));
  const nextReward =
    WALLET_REWARDS.find((reward) => !unlockedKeys.has(reward.key)) || WALLET_REWARDS[0];
  const spendable = wallet.unlockedCredits;
  const webinarUnlocks = ledger.filter(
    (row) => row.type === WalletTxnType.UNLOCK && row.referenceType === "webinar"
  );
  const webinarCredits = webinarUnlocks.reduce((sum, row) => sum + row.amount, 0);

  return {
    ...wallet,
    ledger,
    referralCode,
    referralLink: `${publicAppOrigin()}/register?ref=${referralCode}`,
    rewards: WALLET_REWARDS.map((reward) => ({
      ...reward,
      unlocked: unlockedKeys.has(reward.key),
      canUnlock: wallet.unlockedCredits >= reward.credits,
    })),
    earnActions: WALLET_EARN_ACTIONS,
    claims,
    resumeReview,
    resumeSaved: Boolean(resumeProfile),
    resumeUpdatedAt: resumeProfile?.updatedAt || null,
    mentorBooking,
    openSlots: unlockedKeys.has(WalletRewardKey.MENTOR_SESSION) ? openSlots : [],
    nextMilestone: {
      ...nextReward,
      progress: Math.min(spendable, nextReward.credits),
      remaining: Math.max(0, nextReward.credits - spendable),
    },
    progress: {
      webinarAttended: webinarUnlocks.length > 0,
      webinarCredits: webinarCredits || 99,
      creditsEarned: wallet.unlockedCredits,
      rewardUnlocked: redemptions[0]
        ? {
            key: redemptions[0].rewardKey,
            credits: redemptions[0].creditsSpent,
          }
        : null,
      mentorBooked: mentorBooking
        ? { startsAt: mentorBooking.startsAt, upcoming: mentorBooking.startsAt > new Date() }
        : null,
    },
    user,
  };
}

export async function redeemReward(userId: string, rewardKey: WalletRewardKey) {
  const reward = rewardByKey(rewardKey);
  if (!reward) throw ApiError.badRequest("Unknown reward");
  await releaseDueLockedCredits(userId);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.walletRedemption.findUnique({
      where: { userId_rewardKey: { userId, rewardKey } },
    });
    if (existing) return existing;

    const wallet = await tx.wallet.findUnique({ where: { userId } });
    if (!wallet) throw ApiError.notFound("Wallet not found");
    if (wallet.unlockedCredits < reward.credits) {
      if (wallet.lockedCredits > 0) {
        throw ApiError.badRequest(
          `You have ${wallet.unlockedCredits} available credits. ${wallet.lockedCredits} are still locked until the webinar is attended.`
        );
      }
      throw ApiError.badRequest(
        `You need ${reward.credits} available credits. You have ${wallet.unlockedCredits}.`
      );
    }

    const updated = await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        unlockedCredits: { decrement: reward.credits },
        balanceCredits: { decrement: reward.credits },
      },
    });

    await tx.walletLedger.create({
      data: {
        walletId: wallet.id,
        type: WalletTxnType.REDEEM,
        amount: reward.credits,
        balanceAfter: updated.balanceCredits,
        lockedAfter: updated.lockedCredits,
        unlockedAfter: updated.unlockedCredits,
        referenceType: "reward",
        referenceId: rewardKey,
        note: `Unlocked ${reward.title}`,
      },
    });

    return tx.walletRedemption.create({
      data: {
        userId,
        rewardKey,
        creditsSpent: reward.credits,
      },
    });
  });
}

async function assertUnlocked(userId: string, rewardKey: WalletRewardKey) {
  const row = await prisma.walletRedemption.findUnique({
    where: { userId_rewardKey: { userId, rewardKey } },
  });
  if (!row) {
    throw ApiError.forbidden("Unlock this reward with credits first");
  }
  return row;
}

export async function submitEarnClaim(input: {
  userId: string;
  kind: WalletEarnKind;
  proofUrl?: string;
  note?: string;
}) {
  if (input.kind === WalletEarnKind.REFERRAL) {
    throw ApiError.badRequest("Refer a friend is not open yet");
  }

  if (input.kind !== WalletEarnKind.REFERRAL) {
    const approved = await prisma.walletEarnClaim.findFirst({
      where: {
        userId: input.userId,
        kind: input.kind,
        status: WalletReviewStatus.APPROVED,
      },
    });
    if (approved) {
      throw ApiError.conflict("This reward was already approved");
    }
    const pending = await prisma.walletEarnClaim.findFirst({
      where: {
        userId: input.userId,
        kind: input.kind,
        status: WalletReviewStatus.PENDING,
      },
    });
    if (pending) {
      throw ApiError.conflict("This is already with our team for review");
    }
  }

  if (
    (input.kind === WalletEarnKind.LINKEDIN_POST || input.kind === WalletEarnKind.GOOGLE_REVIEW) &&
    !input.proofUrl?.trim()
  ) {
    throw ApiError.badRequest("Paste the public link so our team can check it");
  }
  if (input.kind === WalletEarnKind.LINKEDIN_POST) {
    const url = input.proofUrl!.trim().toLowerCase();
    if (!url.includes("linkedin.com")) {
      throw ApiError.badRequest("Paste a LinkedIn post link (linkedin.com)");
    }
  }

  return prisma.walletEarnClaim.create({
    data: {
      userId: input.userId,
      kind: input.kind,
      proofUrl: input.proofUrl?.trim() || null,
      note: input.note?.trim() || null,
      credits: earnCreditsFor(input.kind),
      status: WalletReviewStatus.PENDING,
    },
  });
}

export async function reviewEarnClaim(input: {
  claimId: string;
  reviewerId: string;
  approve: boolean;
  reviewNote?: string;
}) {
  const claim = await prisma.walletEarnClaim.findUnique({ where: { id: input.claimId } });
  if (!claim) throw ApiError.notFound("Claim not found");
  if (claim.status !== WalletReviewStatus.PENDING) {
    throw ApiError.badRequest("This claim was already reviewed");
  }

  if (!input.approve) {
    return prisma.walletEarnClaim.update({
      where: { id: claim.id },
      data: {
        status: WalletReviewStatus.REJECTED,
        reviewedById: input.reviewerId,
        reviewedAt: new Date(),
        reviewNote: input.reviewNote?.trim() || "Not approved",
      },
    });
  }

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { userId: claim.userId },
      create: {
        userId: claim.userId,
        balanceCredits: claim.credits,
        unlockedCredits: claim.credits,
        lockedCredits: 0,
      },
      update: {
        balanceCredits: { increment: claim.credits },
        unlockedCredits: { increment: claim.credits },
      },
    });

    await tx.walletLedger.create({
      data: {
        walletId: wallet.id,
        type: WalletTxnType.EARN,
        amount: claim.credits,
        balanceAfter: wallet.balanceCredits,
        lockedAfter: wallet.lockedCredits,
        unlockedAfter: wallet.unlockedCredits,
        referenceType: "earn_claim",
        referenceId: claim.id,
        note: `Approved ${claim.kind.replace(/_/g, " ").toLowerCase()}`,
      },
    });

    return tx.walletEarnClaim.update({
      where: { id: claim.id },
      data: {
        status: WalletReviewStatus.APPROVED,
        reviewedById: input.reviewerId,
        reviewedAt: new Date(),
        reviewNote: input.reviewNote?.trim() || "Approved",
      },
    });
  });
}

export async function listEarnClaims(status?: WalletReviewStatus) {
  return prisma.walletEarnClaim.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function saveResumeReviewFile(input: {
  userId: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}) {
  await assertUnlocked(input.userId, WalletRewardKey.RESUME_REVIEW);
  const safeName = input.originalName.replace(/[^\w.\- ]+/g, "_").slice(0, 80) || "resume.pdf";

  return prisma.resumeReviewRequest.create({
    data: {
      userId: input.userId,
      fileName: safeName,
      storedPath: `db:${safeName}`,
      mimeType: input.mimeType || "application/pdf",
      fileBytes: new Uint8Array(input.buffer),
      status: WalletReviewStatus.PENDING,
    },
    select: {
      id: true,
      fileName: true,
      status: true,
      createdAt: true,
    },
  });
}

export async function listResumeReviews(status?: WalletReviewStatus) {
  return prisma.resumeReviewRequest.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
    omit: { fileBytes: true },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function getResumeReviewFile(input: { requestId: string; actorId: string; isAdmin: boolean }) {
  const row = await prisma.resumeReviewRequest.findUnique({ where: { id: input.requestId } });
  if (!row) throw ApiError.notFound("Resume not found");
  if (!input.isAdmin && row.userId !== input.actorId) {
    throw ApiError.forbidden();
  }
  return row;
}

export async function reviewResumeRequest(input: {
  requestId: string;
  reviewerId: string;
  status: "IN_REVIEW" | "COMPLETED" | "REJECTED";
  expertNote?: string;
}) {
  const row = await prisma.resumeReviewRequest.findUnique({ where: { id: input.requestId } });
  if (!row) throw ApiError.notFound("Resume not found");

  const updated = await prisma.resumeReviewRequest.update({
    where: { id: row.id },
    data: {
      status: input.status as WalletReviewStatus,
      expertNote: input.expertNote?.trim() || row.expertNote,
      reviewedById: input.reviewerId,
      reviewedAt: new Date(),
    },
    include: { user: { select: { name: true, email: true } } },
  });

  if (updated.status === WalletReviewStatus.COMPLETED && updated.user.email) {
    await sendMail({
      to: updated.user.email,
      subject: "Your Skylent resume review is ready",
      text: `Hi ${updated.user.name},\n\nOur expert team has reviewed your resume.\n\n${updated.expertNote || "Open your wallet to see the update."}\n\n— Skylent team`,
    });
  }

  return updated;
}

export async function getResumeProfile(userId: string) {
  await assertUnlocked(userId, WalletRewardKey.RESUME_BUILDER);
  const row = await prisma.resumeProfile.findUnique({ where: { userId } });
  return row?.data ?? emptyResume();
}

export async function saveResumeProfile(userId: string, data: unknown) {
  await assertUnlocked(userId, WalletRewardKey.RESUME_BUILDER);
  const saved = await prisma.resumeProfile.upsert({
    where: { userId },
    create: { userId, data: data as object },
    update: { data: data as object },
  });
  return saved.data;
}

export async function getEbook(userId: string) {
  await assertUnlocked(userId, WalletRewardKey.EBOOK);
  return DIGITAL_MARKETING_EBOOK;
}

export async function getPromptSheet(userId: string) {
  await assertUnlocked(userId, WalletRewardKey.PROMPT_SHEET);
  return AI_PROMPT_CHEATSHEET;
}

export async function listOpenMentorSlots(userId: string) {
  await assertUnlocked(userId, WalletRewardKey.MENTOR_SESSION);
  await ensureDefaultMentorSlots();
  return prisma.mentorSlot.findMany({
    where: { isPublished: true, bookedById: null, startsAt: { gt: new Date() } },
    orderBy: { startsAt: "asc" },
  });
}

export async function bookMentorSlot(userId: string, slotId: string) {
  await assertUnlocked(userId, WalletRewardKey.MENTOR_SESSION);

  const existing = await prisma.mentorSlot.findFirst({
    where: { bookedById: userId, startsAt: { gt: new Date() } },
  });
  if (existing?.id === slotId) {
    return existing;
  }

  const slot = await prisma.mentorSlot.findUnique({ where: { id: slotId } });
  if (!slot || !slot.isPublished) {
    throw ApiError.badRequest("That date is not available. Pick another slot.");
  }
  if (slot.bookedById && slot.bookedById !== userId) {
    throw ApiError.badRequest("That date is not available. Pick another slot.");
  }
  if (slot.startsAt <= new Date()) {
    throw ApiError.badRequest("That slot has passed");
  }

  const booked = await prisma.$transaction(async (tx) => {
    if (existing && existing.id !== slotId) {
      await tx.mentorSlot.update({
        where: { id: existing.id },
        data: { bookedById: null, bookedAt: null },
      });
    }
    return tx.mentorSlot.update({
      where: { id: slot.id },
      data: { bookedById: userId, bookedAt: new Date() },
    });
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });
  if (user?.email) {
    await sendMentorSessionEmail({
      name: user.name,
      email: user.email,
      startsAt: booked.startsAt,
      durationMinutes: booked.durationMinutes,
      meetingUrl: booked.meetingUrl,
    });
  }

  return booked;
}

export async function sendMentorSessionEmail(input: {
  name: string;
  email: string;
  startsAt: Date;
  durationMinutes: number;
  meetingUrl: string;
}) {
  const when = input.startsAt.toLocaleString("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  return sendMail({
    to: input.email,
    subject: "Your 30-minute Skylent mentor session is booked",
    text: [
      `Hi ${input.name},`,
      "",
      "Your 30-minute 1:1 mentor session with the Skylent expert team is confirmed.",
      "",
      `Date & time: ${when} (IST)`,
      `Duration: ${input.durationMinutes} minutes`,
      `Join link: ${input.meetingUrl}`,
      "",
      "Please join 2–3 minutes early. If you need to reschedule, reply to this email.",
      "",
      "— Skylent expert team",
      "support@skylent.live",
    ].join("\n"),
    html: `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;background:#0b0b0f;color:#f5f5f5;border-radius:16px;overflow:hidden;border:1px solid #222">
          <div style="background:#ff6545;padding:20px 24px">
            <p style="margin:0;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#fff">Skylent</p>
            <h1 style="margin:8px 0 0;font-size:22px;color:#fff">Mentor session booked</h1>
          </div>
          <div style="padding:24px">
            <p style="margin:0 0 12px">Hi ${input.name},</p>
            <p style="margin:0 0 16px;color:#d4d4d4">Your 30-minute 1:1 session with our expert team is confirmed.</p>
            <div style="background:#15151b;border:1px solid #2a2a32;border-radius:12px;padding:16px;margin-bottom:18px">
              <p style="margin:0 0 8px"><strong>Date & time:</strong> ${when} (IST)</p>
              <p style="margin:0 0 8px"><strong>Duration:</strong> ${input.durationMinutes} minutes</p>
              <p style="margin:0"><strong>Join link:</strong> <a href="${input.meetingUrl}" style="color:#ff6545">${input.meetingUrl}</a></p>
            </div>
            <p style="margin:0 0 18px;color:#d4d4d4">Join 2–3 minutes early. The same link is saved in your Skylent Wallet.</p>
            <a href="${input.meetingUrl}" style="display:inline-block;background:#ff6545;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">Join the session</a>
            <p style="margin:22px 0 0;font-size:12px;color:#a3a3a3">— Skylent expert team<br/>support@skylent.live</p>
          </div>
        </div>
      `,
  });
}

export async function adminListMentorSlots() {
  await ensureDefaultMentorSlots();
  return prisma.mentorSlot.findMany({
    orderBy: { startsAt: "asc" },
    include: {
      bookedBy: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function adminCreateMentorSlot(input: {
  startsAt: Date;
  meetingUrl: string;
  durationMinutes?: number;
}) {
  if (input.startsAt.getTime() < Date.now() - 60_000) {
    throw ApiError.badRequest("Pick a future date");
  }
  return prisma.mentorSlot.create({
    data: {
      startsAt: input.startsAt,
      meetingUrl: input.meetingUrl.trim(),
      durationMinutes: input.durationMinutes || 30,
      isPublished: true,
    },
  });
}

export async function adminUpdateMentorSlot(
  id: string,
  data: { startsAt?: Date; meetingUrl?: string; isPublished?: boolean }
) {
  return prisma.mentorSlot.update({
    where: { id },
    data,
  });
}

function emptyResume() {
  return {
    name: "",
    role: "",
    phone: "",
    email: "",
    location: "",
    github: "",
    linkedin: "",
    portfolio: "",
    summary: "",
    education: [{ school: "", degree: "", start: "", end: "" }],
    experience: [{ company: "", position: "", start: "", end: "", bullets: [""] }],
    projects: [{ title: "", description: "", start: "", end: "", bullets: [""] }],
    technicalSkills: "",
    softSkills: "",
    languages: "English, Hindi",
  };
}


