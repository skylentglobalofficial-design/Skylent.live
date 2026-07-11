import bcrypt from "bcryptjs";
import {
  AcademicYearStatus,
  AccountStatus,
  CourseComponent,
  CourseEnrollmentStatus,
  CourseMode,
  CourseOfferingStatus,
  ItemType,
  ProgramVisibility,
  SemesterStatus,
  SubjectType,
  TeachingAssignmentRole,
  UserRole,
  PrismaClient,
} from "@prisma/client";

const prisma = new PrismaClient();

const password = "Test@12345";

async function main() {
  const passwordHash = await bcrypt.hash(password, 10);

  const organization = await prisma.organization.upsert({
    where: { slug: "demo-college" },
    update: {
      name: "Demo College",
      email: "admin@demo-college.edu",
      website: "https://demo-college.skylent.local",
      isActive: true,
    },
    create: {
      name: "Demo College",
      slug: "demo-college",
      email: "admin@demo-college.edu",
      website: "https://demo-college.skylent.local",
      domains: {
        create: {
          domain: "demo-college.skylent.local",
          isPrimary: true,
          isVerified: true,
        },
      },
      branding: {
        create: {
          portalName: "Demo College LMS",
          supportEmail: "support@demo-college.edu",
          primaryColor: "#3ecf8e",
          secondaryColor: "#111827",
        },
      },
    },
  });

  await prisma.organizationBranding.upsert({
    where: { organizationId: organization.id },
    update: {
      portalName: "Demo College LMS",
      supportEmail: "support@demo-college.edu",
      primaryColor: "#3ecf8e",
      secondaryColor: "#111827",
    },
    create: {
      organizationId: organization.id,
      portalName: "Demo College LMS",
      supportEmail: "support@demo-college.edu",
      primaryColor: "#3ecf8e",
      secondaryColor: "#111827",
    },
  });

  const superAdmin = await upsertUser({
    name: "Platform Super Admin",
    email: "superadmin@demo.skylent.test",
    role: UserRole.SUPER_ADMIN,
    passwordHash,
    organizationId: organization.id,
    designation: "System Administrator",
    department: "Platform Operations",
  });

  const admin = await upsertUser({
    name: "Demo Admin",
    email: "admin@demo.skylent.test",
    role: UserRole.ORG_ADMIN,
    passwordHash,
    organizationId: organization.id,
    designation: "College Admin",
    department: "Administration",
  });

  const teacher = await upsertUser({
    name: "Demo Teacher",
    email: "teacher@demo.skylent.test",
    role: UserRole.FACULTY,
    passwordHash,
    organizationId: organization.id,
    designation: "Assistant Professor",
    department: "Computer Science",
  });

  const academicYear = await findOrCreateAcademicYear(organization.id);
  const semester = await findOrCreateSemester(organization.id, academicYear.id);
  const program = await findOrCreateProgram(organization.id);

  const batch = await prisma.batch.upsert({
    where: {
      name_organizationId_academicYearId: {
        name: "CSE 2024-2028 Section D",
        organizationId: organization.id,
        academicYearId: academicYear.id,
      },
    },
    update: {
      programId: program.id,
      currentSemesterId: semester.id,
      classTeacherId: teacher.id,
      capacity: 70,
    },
    create: {
      name: "CSE 2024-2028 Section D",
      organizationId: organization.id,
      academicYearId: academicYear.id,
      programId: program.id,
      currentSemesterId: semester.id,
      classTeacherId: teacher.id,
      capacity: 70,
    },
  });

  const student = await upsertUser({
    name: "Demo Student",
    email: "student@demo.skylent.test",
    role: UserRole.STUDENT,
    passwordHash,
    organizationId: organization.id,
    batchId: batch.id,
    enrollmentNo: "DEMO2024001",
  });

  const parent = await upsertUser({
    name: "Demo Parent",
    email: "parent@demo.skylent.test",
    role: UserRole.PARENT,
    passwordHash,
    organizationId: organization.id,
  });

  await prisma.parentStudent.upsert({
    where: {
      parentId_studentId: {
        parentId: parent.id,
        studentId: student.id,
      },
    },
    update: {},
    create: {
      parentId: parent.id,
      studentId: student.id,
    },
  });

  const subject = await prisma.subject.upsert({
    where: {
      code_organizationId: {
        code: "IT302L",
        organizationId: organization.id,
      },
    },
    update: {
      name: "Computer Networks",
      credits: 3,
      type: SubjectType.THEORY,
      isActive: true,
    },
    create: {
      name: "Computer Networks",
      code: "IT302L",
      credits: 3,
      type: SubjectType.THEORY,
      organizationId: organization.id,
      courseOutcomes: ["Understand network layers", "Analyze routing and switching basics"],
      isActive: true,
    },
  });

  await prisma.facultySubject.upsert({
    where: {
      userId_subjectId: {
        userId: teacher.id,
        subjectId: subject.id,
      },
    },
    update: {},
    create: {
      userId: teacher.id,
      subjectId: subject.id,
    },
  });

  await prisma.batchSubject.upsert({
    where: {
      batchId_subjectId: {
        batchId: batch.id,
        subjectId: subject.id,
      },
    },
    update: {},
    create: {
      batchId: batch.id,
      subjectId: subject.id,
    },
  });

  const courseOffering = await prisma.courseOffering.upsert({
    where: {
      subjectId_batchId_semesterId_academicYearId_component_mode: {
        subjectId: subject.id,
        batchId: batch.id,
        semesterId: semester.id,
        academicYearId: academicYear.id,
        component: CourseComponent.THEORY,
        mode: CourseMode.ACADEMIC,
      },
    },
    update: {
      title: "Computer Networks 4th Sem Section D",
      shortName: "CN 4D",
      status: CourseOfferingStatus.PUBLISHED,
      credit: 3,
      programId: program.id,
      organizationId: organization.id,
      mode: CourseMode.ACADEMIC,
      isCertificateEnabled: false,
    },
    create: {
      organizationId: organization.id,
      subjectId: subject.id,
      programId: program.id,
      batchId: batch.id,
      semesterId: semester.id,
      academicYearId: academicYear.id,
      title: "Computer Networks 4th Sem Section D",
      shortName: "CN 4D",
      component: CourseComponent.THEORY,
      credit: 3,
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.ACADEMIC,
      isCertificateEnabled: false,
    },
  });

  // Sample certificate (self-paced) course sharing same class structure
  const certOffering = await prisma.courseOffering.upsert({
    where: {
      subjectId_batchId_semesterId_academicYearId_component_mode: {
        subjectId: subject.id,
        batchId: batch.id,
        semesterId: semester.id,
        academicYearId: academicYear.id,
        component: CourseComponent.THEORY,
        mode: CourseMode.CERTIFICATE,
      },
    },
    update: {
      title: "Computer Networks Fundamentals (Certificate)",
      shortName: "CN Cert",
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.CERTIFICATE,
      isCertificateEnabled: true,
      minWatchPct: 90,
      certificateTitle: "Computer Networks Fundamentals",
      programId: program.id,
      organizationId: organization.id,
    },
    create: {
      organizationId: organization.id,
      subjectId: subject.id,
      programId: program.id,
      batchId: batch.id,
      semesterId: semester.id,
      academicYearId: academicYear.id,
      title: "Computer Networks Fundamentals (Certificate)",
      shortName: "CN Cert",
      component: CourseComponent.THEORY,
      credit: 2,
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.CERTIFICATE,
      isCertificateEnabled: true,
      minWatchPct: 90,
      certificateTitle: "Computer Networks Fundamentals",
    },
  });

  await prisma.teachingAssignment.upsert({
    where: {
      courseOfferingId_facultyId_role: {
        courseOfferingId: certOffering.id,
        facultyId: teacher.id,
        role: TeachingAssignmentRole.PRIMARY,
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      courseOfferingId: certOffering.id,
      facultyId: teacher.id,
      role: TeachingAssignmentRole.PRIMARY,
    },
  });

  await prisma.courseEnrollment.upsert({
    where: {
      studentId_courseOfferingId: {
        studentId: student.id,
        courseOfferingId: certOffering.id,
      },
    },
    update: { status: CourseEnrollmentStatus.ACTIVE },
    create: {
      organizationId: organization.id,
      studentId: student.id,
      courseOfferingId: certOffering.id,
      status: CourseEnrollmentStatus.ACTIVE,
    },
  });

  const certSection = await prisma.contentSection.upsert({
    where: { id: "00000000-0000-4000-8000-000000000101" },
    update: {
      title: "Module 1 — Introduction",
      description: "Watch all videos to complete this certificate course",
      isPublished: true,
      courseOfferingId: certOffering.id,
      organizationId: organization.id,
    },
    create: {
      id: "00000000-0000-4000-8000-000000000101",
      organizationId: organization.id,
      courseOfferingId: certOffering.id,
      title: "Module 1 — Introduction",
      description: "Watch all videos to complete this certificate course",
      position: 0,
      isPublished: true,
    },
  });

  // Only seed a demo video item if section is empty
  const existingItems = await prisma.item.count({ where: { sectionId: certSection.id } });
  if (existingItems === 0) {
    const video = await prisma.video.create({
      data: {
        organizationId: organization.id,
        courseOfferingId: certOffering.id,
        streamUrl: "https://www.youtube.com/watch?v=IPvYjXCsTg8",
        durationSec: 600,
        provider: "youtube",
      },
    });
    await prisma.item.create({
      data: {
        organizationId: organization.id,
        sectionId: certSection.id,
        courseOfferingId: certOffering.id,
        subjectId: subject.id,
        type: ItemType.VIDEO,
        title: "What is Computer Networking?",
        videoId: video.id,
        position: 0,
        durationMin: 10,
        isPublished: true,
        isMandatory: true,
      },
    });
    await prisma.item.create({
      data: {
        organizationId: organization.id,
        sectionId: certSection.id,
        courseOfferingId: certOffering.id,
        subjectId: subject.id,
        type: ItemType.TEXT,
        title: "Course overview notes",
        bodyText:
          "Read this overview, then mark complete. Finish all modules to unlock your certificate.",
        position: 1,
        isPublished: true,
        isMandatory: true,
      },
    });
  }

  await prisma.teachingAssignment.upsert({
    where: {
      courseOfferingId_facultyId_role: {
        courseOfferingId: courseOffering.id,
        facultyId: teacher.id,
        role: TeachingAssignmentRole.PRIMARY,
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      courseOfferingId: courseOffering.id,
      facultyId: teacher.id,
      role: TeachingAssignmentRole.PRIMARY,
    },
  });

  await prisma.courseEnrollment.upsert({
    where: {
      studentId_courseOfferingId: {
        studentId: student.id,
        courseOfferingId: courseOffering.id,
      },
    },
    update: {
      status: CourseEnrollmentStatus.ACTIVE,
    },
    create: {
      organizationId: organization.id,
      studentId: student.id,
      courseOfferingId: courseOffering.id,
      status: CourseEnrollmentStatus.ACTIVE,
    },
  });

  console.log("Demo seed complete.");
  console.table([
    { role: "Super Admin", email: superAdmin.email, password },
    { role: "Admin", email: admin.email, password },
    { role: "Teacher", email: teacher.email, password },
    { role: "Student", email: student.email, password },
    { role: "Parent", email: parent.email, password },
  ]);
}

async function upsertUser(input: {
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  organizationId: string;
  phone?: string;
  enrollmentNo?: string;
  batchId?: string;
  designation?: string;
  department?: string;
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

async function findOrCreateAcademicYear(organizationId: string) {
  const existing = await prisma.academicYear.findFirst({
    where: { organizationId, name: "2025-2026" },
  });

  if (existing) return existing;

  return prisma.academicYear.create({
    data: {
      organizationId,
      name: "2025-2026",
      fromDate: new Date("2025-07-01T00:00:00.000Z"),
      toDate: new Date("2026-06-30T23:59:59.999Z"),
      status: AcademicYearStatus.ACTIVE,
    },
  });
}

async function findOrCreateSemester(organizationId: string, academicYearId: string) {
  const existing = await prisma.semester.findFirst({
    where: { organizationId, academicYearId, name: "Semester IV" },
  });

  if (existing) return existing;

  return prisma.semester.create({
    data: {
      organizationId,
      academicYearId,
      name: "Semester IV",
      fromDate: new Date("2026-01-01T00:00:00.000Z"),
      toDate: new Date("2026-06-30T23:59:59.999Z"),
      status: SemesterStatus.ACTIVE,
    },
  });
}

async function findOrCreateProgram(organizationId: string) {
  return prisma.program.upsert({
    where: {
      code_organizationId: {
        code: "BTECH-CSE",
        organizationId,
      },
    },
    update: {
      name: "Bachelor of Technology - Computer Science",
      visibility: ProgramVisibility.PUBLIC,
      durationYears: 4,
      totalSemesters: 8,
    },
    create: {
      organizationId,
      name: "Bachelor of Technology - Computer Science",
      code: "BTECH-CSE",
      category: "Engineering",
      durationYears: 4,
      totalSemesters: 8,
      visibility: ProgramVisibility.PUBLIC,
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
