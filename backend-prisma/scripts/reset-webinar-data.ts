import dotenv from "dotenv";
import path from "node:path";
import { OtpPurpose, PrismaClient } from "@prisma/client";

type Target = "local" | "prod";

const target = process.argv[2] as Target | undefined;
const confirmed = process.argv.includes("--confirm");
const confirmedProduction = process.argv.includes("--confirm-prod");
const slug = valueAfter("--slug");

if (target !== "local" && target !== "prod") {
  printUsage();
  process.exit(1);
}

if (target === "local" && !confirmed) {
  console.error("Refusing local reset without --confirm.");
  process.exit(1);
}

if (target === "prod" && !confirmedProduction) {
  console.error("Refusing production reset without --confirm-prod.");
  process.exit(1);
}

const root = process.cwd();
dotenv.config({ path: path.join(root, ".env"), override: true });

if (target === "local") {
  const localEnv = dotenv.config({
    path: path.join(root, ".env.local"),
    override: true,
  });
  if (localEnv.error) {
    console.error("Local reset requires backend-prisma/.env.local for Docker Postgres.");
    process.exit(1);
  }
}

assertDatabaseTarget(target, process.env.DATABASE_URL);

const prisma = new PrismaClient();

try {
  const registrations = await prisma.webinarRegistration.findMany({
    where: slug
      ? { webinar: { slug } }
      : undefined,
    select: {
      id: true,
      userId: true,
      email: true,
      registrationCode: true,
      status: true,
      amountInr: true,
      webinar: { select: { slug: true, title: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  console.log(`${target} webinar registrations to reset: ${registrations.length}`);
  for (const registration of registrations) {
    console.log(
      `- ${registration.registrationCode} | ${registration.email} | ${registration.status} | ${registration.webinar.slug}`
    );
  }

  if (registrations.length === 0) {
    console.log("Nothing to reset.");
    process.exit(0);
  }

  const registrationIds = registrations.map((registration) => registration.id);
  const userIds = [
    ...new Set(
      registrations
        .map((registration) => registration.userId)
        .filter((userId): userId is string => Boolean(userId))
    ),
  ];

  const wallets = await prisma.wallet.findMany({
    where: { userId: { in: userIds } },
    select: {
      id: true,
      userId: true,
      ledger: {
        select: { referenceType: true, referenceId: true },
      },
    },
  });

  const affectedRegistrationIds = new Set(registrationIds);
  const unsafeWallets = wallets.filter((wallet) =>
    wallet.ledger.some(
      (entry) =>
        entry.referenceType !== "WEBINAR_REGISTRATION" ||
        !entry.referenceId ||
        !affectedRegistrationIds.has(entry.referenceId)
    )
  );

  if (unsafeWallets.length > 0) {
    throw new Error(
      `Refusing to clear ${unsafeWallets.length} wallet(s) containing non-webinar ledger entries.`
    );
  }

  const result = await prisma.$transaction(async (tx) => {
    const payments = await tx.webinarPayment.deleteMany({
      where: { registrationId: { in: registrationIds } },
    });
    const attendance = await tx.webinarAttendance.deleteMany({
      where: { registrationId: { in: registrationIds } },
    });
    const deletedRegistrations = await tx.webinarRegistration.deleteMany({
      where: { id: { in: registrationIds } },
    });
    const deletedOtps = await tx.otpChallenge.deleteMany({
      where: { purpose: OtpPurpose.WEBINAR_REGISTER },
    });

    let resetWallets = 0;
    for (const wallet of wallets) {
      await tx.walletLedger.deleteMany({ where: { walletId: wallet.id } });
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceCredits: 0, lockedCredits: 0, unlockedCredits: 0 },
      });
      resetWallets += 1;
    }

    return {
      deletedRegistrations: deletedRegistrations.count,
      deletedPayments: payments.count,
      deletedAttendance: attendance.count,
      deletedOtps: deletedOtps.count,
      resetWallets,
    };
  }, { maxWait: 15_000, timeout: 60_000 });

  console.log(JSON.stringify(result, null, 2));
} finally {
  await prisma.$disconnect();
}

function valueAfter(flag: string) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function assertDatabaseTarget(mode: Target, value?: string) {
  if (!value) {
    throw new Error(`DATABASE_URL is required for ${mode} reset.`);
  }

  const host = new URL(value).hostname.toLowerCase();
  const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(host);
  const isNeonHost = host === "neon.tech" || host.endsWith(".neon.tech");
  const valid = mode === "local" ? isLocalHost : isNeonHost;

  if (!valid) {
    const expected = mode === "local" ? "Docker Postgres on localhost" : "Neon Postgres";
    throw new Error(`Refusing ${mode} reset: expected ${expected}, found ${host}.`);
  }
}

function printUsage() {
  console.log(`Usage:
  npm run reset:webinars -- local --confirm
  npm run reset:webinars -- prod --confirm-prod
  npm run reset:webinars -- local --confirm --slug webinar-slug`);
}
