import { WalletTxnType } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

export async function getOrCreateWallet(userId: string) {
  return prisma.wallet.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });
}

export async function getWalletByUserId(userId: string) {
  const wallet = await getOrCreateWallet(userId);
  const ledger = await prisma.walletLedger.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return { ...wallet, ledger };
}

/** Credit locked wallet balance after webinar payment. */
export async function creditLockedWallet(input: {
  userId: string;
  amount: number;
  referenceType: string;
  referenceId: string;
  note?: string;
}) {
  if (input.amount <= 0) {
    throw ApiError.badRequest("Credit amount must be positive");
  }

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { userId: input.userId },
      create: {
        userId: input.userId,
        balanceCredits: input.amount,
        lockedCredits: input.amount,
        unlockedCredits: 0,
      },
      update: {
        balanceCredits: { increment: input.amount },
        lockedCredits: { increment: input.amount },
      },
    });

    await tx.walletLedger.create({
      data: {
        walletId: wallet.id,
        type: WalletTxnType.CREDIT_LOCK,
        amount: input.amount,
        balanceAfter: wallet.balanceCredits,
        lockedAfter: wallet.lockedCredits,
        unlockedAfter: wallet.unlockedCredits,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        note: input.note ?? "Webinar purchase — credits locked until attendance",
      },
    });

    return wallet;
  });
}

/** Unlock locked credits after qualifying attendance. */
export async function unlockWalletCredits(input: {
  userId: string;
  amount: number;
  referenceType: string;
  referenceId: string;
  note?: string;
}) {
  if (input.amount <= 0) {
    throw ApiError.badRequest("Unlock amount must be positive");
  }

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findUnique({ where: { userId: input.userId } });
    if (!wallet) {
      throw ApiError.notFound("Wallet not found");
    }
    if (wallet.lockedCredits < input.amount) {
      throw ApiError.badRequest("Insufficient locked credits to unlock");
    }

    const updated = await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        lockedCredits: { decrement: input.amount },
        unlockedCredits: { increment: input.amount },
      },
    });

    await tx.walletLedger.create({
      data: {
        walletId: wallet.id,
        type: WalletTxnType.UNLOCK,
        amount: input.amount,
        balanceAfter: updated.balanceCredits,
        lockedAfter: updated.lockedCredits,
        unlockedAfter: updated.unlockedCredits,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        note: input.note ?? "Credits unlocked after webinar attendance",
      },
    });

    return updated;
  });
}
