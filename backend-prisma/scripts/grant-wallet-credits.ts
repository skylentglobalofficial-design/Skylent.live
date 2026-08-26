/**
 * One-off: unlock leftover locked credits and add available credits.
 * Usage: NODE_ENV=production npx tsx scripts/grant-wallet-credits.ts email amount
 */
import "../src/load-env.js";
import { PrismaClient, WalletTxnType } from "@prisma/client";
import { unlockWalletCredits } from "../src/services/wallet.service.js";
import { releaseDueLockedCredits } from "../src/services/wallet-rewards.service.js";

const prisma = new PrismaClient();
const email = process.argv[2];
const extra = Number(process.argv[3] || 1000);

if (!email || !Number.isFinite(extra) || extra <= 0) {
  console.error("Usage: npx tsx scripts/grant-wallet-credits.ts email amount");
  process.exit(1);
}

const user = await prisma.user.findUnique({
  where: { email },
  select: { id: true, name: true, email: true, wallet: true },
});
if (!user) {
  throw new Error(`No user for ${email}`);
}

await releaseDueLockedCredits(user.id);

let wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
if (!wallet) {
  wallet = await prisma.wallet.create({ data: { userId: user.id } });
}

if (wallet.lockedCredits > 0) {
  await unlockWalletCredits({
    userId: user.id,
    amount: wallet.lockedCredits,
    referenceType: "admin_grant",
    referenceId: user.id,
    note: "Locked webinar credits released so rewards can be unlocked",
  });
}

wallet = await prisma.wallet.update({
  where: { userId: user.id },
  data: {
    balanceCredits: { increment: extra },
    unlockedCredits: { increment: extra },
  },
});

await prisma.walletLedger.create({
  data: {
    walletId: wallet.id,
    type: WalletTxnType.ADJUSTMENT,
    amount: extra,
    balanceAfter: wallet.balanceCredits,
    lockedAfter: wallet.lockedCredits,
    unlockedAfter: wallet.unlockedCredits,
    referenceType: "admin_grant",
    referenceId: user.id,
    note: `Added ${extra} available credits`,
  },
});

console.log({
  email: user.email,
  name: user.name,
  balanceCredits: wallet.balanceCredits,
  lockedCredits: wallet.lockedCredits,
  unlockedCredits: wallet.unlockedCredits,
});

await prisma.$disconnect();
