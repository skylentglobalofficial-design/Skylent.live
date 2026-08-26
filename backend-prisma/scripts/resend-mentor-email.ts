import "../src/load-env.js";
import { PrismaClient } from "@prisma/client";
import { sendMentorSessionEmail } from "../src/services/wallet-rewards.service.js";

const prisma = new PrismaClient();
const email = process.argv[2] || "satvik764@gmail.com";

async function main() {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true },
  });
  if (!user?.email) throw new Error(`No user for ${email}`);

  const slot = await prisma.mentorSlot.findFirst({
    where: { bookedById: user.id, startsAt: { gt: new Date() } },
    orderBy: { startsAt: "asc" },
  });
  if (!slot) throw new Error("No upcoming mentor session");

  const result = await sendMentorSessionEmail({
    name: user.name,
    email: user.email,
    startsAt: slot.startsAt,
    durationMinutes: slot.durationMinutes,
    meetingUrl: slot.meetingUrl,
  });
  console.log({
    to: user.email,
    when: slot.startsAt.toISOString(),
    sent: result.sent,
    smtpHost: process.env.SMTP_HOST || null,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
