import { PrismaClient, WebinarStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" } });
  const w = await prisma.webinar.upsert({
    where: { slug: "ai-marketing-launchpad-2026" },
    update: {
      status: WebinarStatus.PUBLISHED,
      startsAt: new Date("2026-08-16T12:30:00.000Z"), // Sunday 16 Aug 2026, 6:00 PM IST
      zoomJoinUrl: "https://zoom.us/j/00000000000",
      zoomMeetingId: "00000000000",
      priceInr: 99,
    },
    create: {
      slug: "ai-marketing-launchpad-2026",
      title: "AI Marketing Launchpad Masterclass 2026",
      subtitle: "Live Marketing & AI Masterclass",
      description: "Automate marketing funnels and ad campaigns with GenAI.",
      startsAt: new Date("2026-08-16T12:30:00.000Z"),
      durationMinutes: 90,
      priceInr: 99,
      status: WebinarStatus.PUBLISHED,
      zoomJoinUrl: "https://zoom.us/j/00000000000",
      zoomMeetingId: "00000000000",
      zoomPasscode: "skylent",
      minAttendanceMinutes: 30,
      speakerName: "Dr. Satvik Sharma",
      createdById: admin?.id,
    },
  });
  console.log("Webinar ready:", w.slug, w.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
