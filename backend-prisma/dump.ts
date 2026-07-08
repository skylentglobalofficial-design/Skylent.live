import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const enrollments = await prisma.courseEnrollment.findMany({
    where: { courseOfferingId: "9fa438d0-5041-4144-8e2c-4ce2d93c3eb3" },
    include: { student: true }
  });
  console.log("Enrollments:", enrollments.map(e => e.student.email));
}
main().catch(console.error);
