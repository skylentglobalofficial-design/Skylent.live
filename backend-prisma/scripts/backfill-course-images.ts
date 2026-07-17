/**
 * One-off: assign Unsplash cover images to course offerings missing imageUrl.
 * Run: npx tsx scripts/backfill-course-images.ts
 */
import "../src/load-env.js";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const IMAGES: Array<{ keys: string[]; url: string }> = [
  {
    keys: ["network"],
    url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&h=450&fit=crop&auto=format&q=80",
  },
  {
    keys: ["web", "html", "css"],
    url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=450&fit=crop&auto=format&q=80",
  },
  {
    keys: ["python"],
    url: "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800&h=450&fit=crop&auto=format&q=80",
  },
  {
    keys: ["git"],
    url: "https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?w=800&h=450&fit=crop&auto=format&q=80",
  },
  {
    keys: ["data", "sql", "database"],
    url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=450&fit=crop&auto=format&q=80",
  },
];

const DEFAULT =
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=450&fit=crop&auto=format&q=80";

async function main() {
  const offerings = await prisma.courseOffering.findMany({
    include: { subject: { select: { name: true, code: true } } },
  });

  let updated = 0;
  for (const o of offerings) {
    // Always refresh seed demo courses to correct subject images
    const hay = `${o.title} ${o.subject?.name || ""} ${o.subject?.code || ""}`.toLowerCase();
    const match = IMAGES.find((e) => e.keys.some((k) => hay.includes(k)));
    const imageUrl = match?.url || DEFAULT;

    if (o.imageUrl === imageUrl) continue;

    await prisma.courseOffering.update({
      where: { id: o.id },
      data: { imageUrl },
    });
    updated++;
    console.log(`✓ ${o.title} → ${match?.keys[0] || "default"}`);
  }

  console.log(`\nUpdated ${updated} of ${offerings.length} offerings.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
