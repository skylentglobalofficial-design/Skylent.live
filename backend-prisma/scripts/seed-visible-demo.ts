/**
 * Fills the local (or current DATABASE_URL) demo so Super Admin inspect
 * and teacher syllabus have something a non-tech person can click.
 */
import "../src/load-env.js";
import { PrismaClient } from "@prisma/client";
import { seedModuleSyllabus, seedVisibleCollegePack } from "../prisma/seed-visible-pack.js";

const prisma = new PrismaClient();

async function main() {
  const demo = await prisma.organization.findUnique({
    where: { slug: "demo-college" },
    select: { id: true },
  });
  if (demo) {
    const teacher = await prisma.user.findUnique({
      where: { email: "teacher@demo.skylent.test" },
    });
    const academic = await prisma.courseOffering.findFirst({
      where: { organizationId: demo.id, mode: "ACADEMIC" },
      select: { id: true, subjectId: true, batchId: true },
    });
    if (teacher && academic) {
      await seedModuleSyllabus(prisma, {
        organizationId: demo.id,
        courseOfferingId: academic.id,
        subjectId: academic.subjectId,
        batchId: academic.batchId,
        createdBy: teacher.id,
        sectionTitle: "Module 1",
      });
      console.log("Demo College academic syllabus ready");
    }
  }

  for (const slug of ["apex-institute", "nimbus-business", "harbor-polytechnic"]) {
    const org = await prisma.organization.findUnique({ where: { slug } });
    if (!org) {
      console.log(`skip ${slug}: organization missing`);
      continue;
    }
    const teacher = await prisma.user.findFirst({
      where: { organizationId: org.id, role: "FACULTY" },
    });
    const student = await prisma.user.findFirst({
      where: { organizationId: org.id, role: "STUDENT" },
    });
    if (!teacher || !student) {
      console.log(`skip ${slug}: missing teacher/student`);
      continue;
    }
    await seedVisibleCollegePack(prisma, {
      organizationId: org.id,
      teacherId: teacher.id,
      studentId: student.id,
    });
    console.log(`${org.name} course + drive ready`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
