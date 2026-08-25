/**
 * Upsert the extra demo colleges + logins onto the current DATABASE_URL.
 * Intended for Neon when the user explicitly wants those test tenants live.
 * Does not run the full prisma seed (courses, webinars, labs).
 */
import path from "node:path";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { AccountStatus, PrismaClient, UserRole } from "@prisma/client";

dotenv.config({ path: path.join(process.cwd(), ".env"), override: true });

const host = (() => {
  try {
    return new URL(process.env.DATABASE_URL || "").hostname.toLowerCase();
  } catch {
    return "";
  }
})();

if (!host.endsWith(".neon.tech") && host !== "neon.tech") {
  console.error(`Refusing to run: expected Neon DATABASE_URL, found ${host || "none"}`);
  process.exit(1);
}

const prisma = new PrismaClient();
const password = "Test@12345";

const TENANTS = [
  {
    name: "Apex Institute of Technology",
    slug: "apex-institute",
    email: "office@apex.skylent.test",
    adminEmail: "admin@apex.skylent.test",
    teacherEmail: "teacher@apex.skylent.test",
    studentEmail: "student@apex.skylent.test",
  },
  {
    name: "Nimbus Business School",
    slug: "nimbus-business",
    email: "office@nimbus.skylent.test",
    adminEmail: "admin@nimbus.skylent.test",
    teacherEmail: "teacher@nimbus.skylent.test",
    studentEmail: "student@nimbus.skylent.test",
  },
  {
    name: "Harbor Polytechnic",
    slug: "harbor-polytechnic",
    email: "office@harbor.skylent.test",
    adminEmail: "admin@harbor.skylent.test",
    teacherEmail: "teacher@harbor.skylent.test",
    studentEmail: "student@harbor.skylent.test",
  },
] as const;

async function upsertUser(input: {
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  organizationId: string;
  designation?: string;
  department?: string;
  enrollmentNo?: string;
}) {
  const { passwordHash, ...user } = input;
  return prisma.user.upsert({
    where: { email: user.email },
    update: {
      ...user,
      password: passwordHash,
      status: AccountStatus.ACTIVE,
    },
    create: {
      ...user,
      password: passwordHash,
      status: AccountStatus.ACTIVE,
    },
  });
}

async function seedExtraCollege(
  input: (typeof TENANTS)[number],
  passwordHash: string
) {
  const organization = await prisma.organization.upsert({
    where: { slug: input.slug },
    update: {
      name: input.name,
      email: input.email,
      isActive: true,
    },
    create: {
      name: input.name,
      slug: input.slug,
      email: input.email,
      isActive: true,
      domains: {
        create: {
          domain: `${input.slug}.skylent.local`,
          isPrimary: true,
          isVerified: true,
        },
      },
      branding: {
        create: {
          portalName: `${input.name} LMS`,
          supportEmail: input.email,
        },
      },
    },
  });

  await prisma.organizationBranding.upsert({
    where: { organizationId: organization.id },
    update: { portalName: `${input.name} LMS`, supportEmail: input.email },
    create: {
      organizationId: organization.id,
      portalName: `${input.name} LMS`,
      supportEmail: input.email,
    },
  });

  await upsertUser({
    name: `${input.name} Admin`,
    email: input.adminEmail,
    role: UserRole.ORG_ADMIN,
    passwordHash,
    organizationId: organization.id,
    designation: "College Admin",
    department: "Administration",
  });
  await upsertUser({
    name: `${input.name} Teacher`,
    email: input.teacherEmail,
    role: UserRole.FACULTY,
    passwordHash,
    organizationId: organization.id,
    designation: "Faculty",
    department: "Academics",
  });
  await upsertUser({
    name: `${input.name} Student`,
    email: input.studentEmail,
    role: UserRole.STUDENT,
    passwordHash,
    organizationId: organization.id,
    enrollmentNo: `${input.slug.toUpperCase()}-001`,
  });

  return organization.slug;
}

async function main() {
  console.log(`[seed-demo-tenants] ${host}`);
  const passwordHash = await bcrypt.hash(password, 10);
  const slugs: string[] = [];
  for (const tenant of TENANTS) {
    slugs.push(await seedExtraCollege(tenant, passwordHash));
  }
  console.log("Upserted tenants:", slugs.join(", "));
  console.log("Password for all new college logins:", password);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
