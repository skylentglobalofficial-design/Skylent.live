import process from "node:process";
import "../src/load-env.js";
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
  VirtualLabLanguage,
  VirtualLabStatus,
  WebinarStatus,
  PrismaClient,
} from "@prisma/client";
import { seedModuleSyllabus, seedVisibleCollegePack } from "./seed-visible-pack.js";

const prisma = new PrismaClient();

const password = "Test@12345";

/** Subject-relevant cover images (Unsplash) for seeded course cards. */
const COURSE_IMAGES = {
  networks:
    "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&h=450&fit=crop&auto=format&q=80",
  web: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=450&fit=crop&auto=format&q=80",
  python:
    "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800&h=450&fit=crop&auto=format&q=80",
  git: "https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?w=800&h=450&fit=crop&auto=format&q=80",
  learning:
    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=450&fit=crop&auto=format&q=80",
} as const;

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

  // Student used to demo certificate PDF with dynamic name stamping
  const satvik = await upsertUser({
    name: "Satvik Srivastava",
    email: "satvik@demo.skylent.test",
    role: UserRole.STUDENT,
    passwordHash,
    organizationId: organization.id,
    batchId: batch.id,
    enrollmentNo: "DEMO2024002",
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
      imageUrl: COURSE_IMAGES.networks,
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
      imageUrl: COURSE_IMAGES.networks,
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
      imageUrl: COURSE_IMAGES.networks,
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
      imageUrl: COURSE_IMAGES.networks,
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

  // ── Web Development certificate course (2 videos) for Satvik flow ──
  const webSubject = await prisma.subject.upsert({
    where: {
      code_organizationId: {
        code: "WD101C",
        organizationId: organization.id,
      },
    },
    update: {
      name: "Web Development Basics",
      credits: 2,
      type: SubjectType.THEORY,
      isActive: true,
    },
    create: {
      name: "Web Development Basics",
      code: "WD101C",
      credits: 2,
      type: SubjectType.THEORY,
      organizationId: organization.id,
      courseOutcomes: ["Build simple web pages", "Understand HTML & CSS basics"],
      isActive: true,
    },
  });

  await prisma.facultySubject.upsert({
    where: {
      userId_subjectId: {
        userId: teacher.id,
        subjectId: webSubject.id,
      },
    },
    update: {},
    create: {
      userId: teacher.id,
      subjectId: webSubject.id,
    },
  });

  await prisma.batchSubject.upsert({
    where: {
      batchId_subjectId: {
        batchId: batch.id,
        subjectId: webSubject.id,
      },
    },
    update: {},
    create: {
      batchId: batch.id,
      subjectId: webSubject.id,
    },
  });

  const webCertOffering = await prisma.courseOffering.upsert({
    where: {
      subjectId_batchId_semesterId_academicYearId_component_mode: {
        subjectId: webSubject.id,
        batchId: batch.id,
        semesterId: semester.id,
        academicYearId: academicYear.id,
        component: CourseComponent.THEORY,
        mode: CourseMode.CERTIFICATE,
      },
    },
    update: {
      title: "Web Development Basics (Certificate)",
      shortName: "Web Cert",
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.CERTIFICATE,
      isCertificateEnabled: true,
      minWatchPct: 90,
      certificateTitle: "Web Development Basics",
      programId: program.id,
      organizationId: organization.id,
      imageUrl: COURSE_IMAGES.web,
    },
    create: {
      organizationId: organization.id,
      subjectId: webSubject.id,
      programId: program.id,
      batchId: batch.id,
      semesterId: semester.id,
      academicYearId: academicYear.id,
      title: "Web Development Basics (Certificate)",
      shortName: "Web Cert",
      component: CourseComponent.THEORY,
      credit: 2,
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.CERTIFICATE,
      isCertificateEnabled: true,
      minWatchPct: 90,
      certificateTitle: "Web Development Basics",
      imageUrl: COURSE_IMAGES.web,
    },
  });

  await prisma.teachingAssignment.upsert({
    where: {
      courseOfferingId_facultyId_role: {
        courseOfferingId: webCertOffering.id,
        facultyId: teacher.id,
        role: TeachingAssignmentRole.PRIMARY,
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      courseOfferingId: webCertOffering.id,
      facultyId: teacher.id,
      role: TeachingAssignmentRole.PRIMARY,
    },
  });

  // Enroll Satvik (primary tester) + demo student
  for (const enrollee of [satvik, student]) {
    await prisma.courseEnrollment.upsert({
      where: {
        studentId_courseOfferingId: {
          studentId: enrollee.id,
          courseOfferingId: webCertOffering.id,
        },
      },
      update: { status: CourseEnrollmentStatus.ACTIVE },
      create: {
        organizationId: organization.id,
        studentId: enrollee.id,
        courseOfferingId: webCertOffering.id,
        status: CourseEnrollmentStatus.ACTIVE,
      },
    });
  }

  const webSection = await prisma.contentSection.upsert({
    where: { id: "00000000-0000-4000-8000-000000000201" },
    update: {
      title: "Module 1 — Get started",
      description: "Watch both videos (90%+) to unlock the certificate",
      isPublished: true,
      courseOfferingId: webCertOffering.id,
      organizationId: organization.id,
    },
    create: {
      id: "00000000-0000-4000-8000-000000000201",
      organizationId: organization.id,
      courseOfferingId: webCertOffering.id,
      title: "Module 1 — Get started",
      description: "Watch both videos (90%+) to unlock the certificate",
      position: 0,
      isPublished: true,
    },
  });

  const webItemCount = await prisma.item.count({ where: { sectionId: webSection.id } });
  if (webItemCount === 0) {
    const videos = [
      {
        title: "HTML in 100 Seconds",
        streamUrl: "https://www.youtube.com/watch?v=ok-plXXHlWw",
        durationSec: 120,
      },
      {
        title: "CSS in 100 Seconds",
        streamUrl: "https://www.youtube.com/watch?v=OEV8gMkCHXQ",
        durationSec: 120,
      },
    ];

    for (let i = 0; i < videos.length; i++) {
      const v = videos[i]!;
      const video = await prisma.video.create({
        data: {
          organizationId: organization.id,
          courseOfferingId: webCertOffering.id,
          streamUrl: v.streamUrl,
          durationSec: v.durationSec,
          provider: "youtube",
        },
      });
      await prisma.item.create({
        data: {
          organizationId: organization.id,
          sectionId: webSection.id,
          courseOfferingId: webCertOffering.id,
          subjectId: webSubject.id,
          type: ItemType.VIDEO,
          title: v.title,
          videoId: video.id,
          position: i,
          durationMin: Math.max(1, Math.ceil(v.durationSec / 60)),
          isPublished: true,
          isMandatory: true,
        },
      });
    }
  }

  // ── Other class (batch) student — must NOT see Section D–only allotments ──
  const otherBatch = await prisma.batch.upsert({
    where: {
      name_organizationId_academicYearId: {
        name: "CSE 2024-2028 Section E",
        organizationId: organization.id,
        academicYearId: academicYear.id,
      },
    },
    update: {
      programId: program.id,
      currentSemesterId: semester.id,
      capacity: 60,
    },
    create: {
      name: "CSE 2024-2028 Section E",
      organizationId: organization.id,
      academicYearId: academicYear.id,
      programId: program.id,
      currentSemesterId: semester.id,
      capacity: 60,
    },
  });

  const otherStudent = await upsertUser({
    name: "Other Class Student",
    email: "otherclass@demo.skylent.test",
    role: UserRole.STUDENT,
    passwordHash,
    organizationId: organization.id,
    batchId: otherBatch.id,
    enrollmentNo: "DEMO2024E01",
  });

  // ── Certificate course 1: only Satvik (selective allotment) ──
  const pythonCert = await seedCertificateCourse({
    organizationId: organization.id,
    programId: program.id,
    batchId: batch.id,
    semesterId: semester.id,
    academicYearId: academicYear.id,
    facultyId: teacher.id,
    subjectCode: "PY101C",
    subjectName: "Python for Beginners",
    offeringTitle: "Python for Beginners (Certificate)",
    shortName: "Py Cert",
    certificateTitle: "Python for Beginners",
    imageUrl: COURSE_IMAGES.python,
    sectionId: "00000000-0000-4000-8000-000000000301",
    sectionTitle: "Module 1 — Python intro",
    videos: [
      {
        title: "Python in 100 Seconds",
        streamUrl: "https://www.youtube.com/watch?v=x7X9w_GIm1s",
        durationSec: 120,
      },
    ],
    enrollStudentIds: [satvik.id], // ONLY Satvik — not whole batch
  });

  // ── Certificate course 2: Satvik + Demo Student (both in Section D) ──
  const gitCert = await seedCertificateCourse({
    organizationId: organization.id,
    programId: program.id,
    batchId: batch.id,
    semesterId: semester.id,
    academicYearId: academicYear.id,
    facultyId: teacher.id,
    subjectCode: "GT101C",
    subjectName: "Git & Version Control",
    offeringTitle: "Git & Version Control (Certificate)",
    shortName: "Git Cert",
    certificateTitle: "Git & Version Control",
    imageUrl: COURSE_IMAGES.git,
    sectionId: "00000000-0000-4000-8000-000000000401",
    sectionTitle: "Module 1 — Git basics",
    videos: [
      {
        title: "Git in 100 Seconds",
        streamUrl: "https://www.youtube.com/watch?v=hwP7WQkmECE",
        durationSec: 120,
      },
      {
        title: "GitHub in 100 Seconds",
        streamUrl: "https://www.youtube.com/watch?v=pBy1zgt0XPc",
        durationSec: 120,
      },
    ],
    enrollStudentIds: [satvik.id, student.id], // both Section D students
  });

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

  await seedModuleSyllabus(prisma, {
    organizationId: organization.id,
    courseOfferingId: courseOffering.id,
    subjectId: subject.id,
    batchId: batch.id,
    createdBy: teacher.id,
    sectionTitle: "Module 1",
  });

  // ── Independent open learner (no college affiliation) ──
  const openStudent = await upsertUser({
    name: "Open Learner Demo",
    email: "open@demo.skylent.test",
    role: UserRole.OPEN_STUDENT,
    passwordHash,
    organizationId: null,
  });

  // Dedicated certificate course for marketplace / open learners
  const openCert = await seedCertificateCourse({
    organizationId: organization.id,
    programId: program.id,
    batchId: batch.id,
    semesterId: semester.id,
    academicYearId: academicYear.id,
    facultyId: teacher.id,
    subjectCode: "DS101C",
    subjectName: "Digital Skills Essentials",
    offeringTitle: "Digital Skills Essentials (Certificate)",
    shortName: "Digital Skills",
    certificateTitle: "Digital Skills Essentials",
    imageUrl: COURSE_IMAGES.learning,
    sectionId: "00000000-0000-4000-8000-000000000501",
    sectionTitle: "Module 1 — Start here",
    videos: [
      {
        title: "What is the Internet? (crash course)",
        streamUrl: "https://www.youtube.com/watch?v=Dxcc6ycZ73M",
        durationSec: 300,
      },
      {
        title: "How computers work — binary",
        streamUrl: "https://www.youtube.com/watch?v=Xpk67YzOn5w",
        durationSec: 240,
      },
    ],
    // Open learner only — not college students
    enrollStudentIds: [openStudent.id],
  });

  // Text item so open learner can complete without only videos
  const openSectionItems = await prisma.item.count({
    where: { sectionId: "00000000-0000-4000-8000-000000000501", type: ItemType.TEXT },
  });
  if (openSectionItems === 0) {
    await prisma.item.create({
      data: {
        organizationId: organization.id,
        sectionId: "00000000-0000-4000-8000-000000000501",
        courseOfferingId: openCert.id,
        subjectId: (
          await prisma.subject.findFirst({
            where: { code: "DS101C", organizationId: organization.id },
            select: { id: true },
          })
        )!.id,
        type: ItemType.TEXT,
        title: "Welcome — how this course works",
        bodyText:
          "You bought this certificate course as an independent learner (no college enrollment). " +
          "Watch every video to 90%+, mark this note complete, then download your certificate.",
        position: 99,
        isPublished: true,
        isMandatory: true,
      },
    });
  }

  // ── Public webinar acquisition funnel demo ──
  const webinar = await prisma.webinar.upsert({
    where: { slug: "ai-marketing-launchpad-2026" },
    update: {
      title: "AI Marketing Launchpad Masterclass 2026",
      subtitle: "Live AI Marketing Masterclass",
      description:
        "Join growth leaders & AI marketing strategists for an exclusive hands-on session on leveraging GenAI for automated content, campaign optimization, and high-converting marketing funnels.",
      startsAt: new Date("2026-08-16T12:30:00.000Z"), // 6:00 PM IST
      durationMinutes: 90,
      priceInr: 99,
      status: WebinarStatus.PUBLISHED,
      zoomJoinUrl: "https://zoom.us/j/00000000000",
      zoomMeetingId: "00000000000",
      zoomPasscode: "skylent",
      minAttendanceMinutes: 30,
      speakerName: "Dr. Satvik Sharma",
      speakerTitle: "Chief Growth Strategist & AI Lead",
      speakerBio:
        "14+ years building automated marketing funnels and high-performing AI campaigns.",
      speakerImageUrl:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
      agenda: [
        "Automating Content Creation with GenAI Models",
        "Building High-Converting AI Marketing Funnels",
        "Data-Driven Campaign Optimization & Retargeting",
        "Live Q&A Session with Growth Architects",
      ],
      createdById: superAdmin.id,
    },
    create: {
      slug: "ai-marketing-launchpad-2026",
      title: "AI Marketing Launchpad Masterclass 2026",
      subtitle: "Live AI Marketing Masterclass",
      description:
        "Join growth leaders & AI marketing strategists for an exclusive hands-on session on leveraging GenAI for automated content, campaign optimization, and high-converting marketing funnels.",
      startsAt: new Date("2026-08-16T12:30:00.000Z"),
      durationMinutes: 90,
      priceInr: 99,
      status: WebinarStatus.PUBLISHED,
      zoomJoinUrl: "https://zoom.us/j/00000000000",
      zoomMeetingId: "00000000000",
      zoomPasscode: "skylent",
      minAttendanceMinutes: 30,
      speakerName: "Dr. Satvik Sharma",
      speakerTitle: "Chief Cloud Architect & Ex-Google Staff Engineer",
      speakerBio:
        "14+ years building high-scale distributed systems and enterprise AI solutions.",
      speakerImageUrl:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
      agenda: [
        "Architecting High-Throughput Cloud Microservices",
        "Deploying LLMs & Retrieval Augmented Generation (RAG)",
        "Cost Optimization & Serverless Workflows",
        "Live Q&A Session with Chief Architects",
      ],
      createdById: superAdmin.id,
    },
  });

  await seedVirtualLabs();

  const extraTenants = await Promise.all([
    seedExtraCollege({
      name: "Apex Institute of Technology",
      slug: "apex-institute",
      email: "office@apex.skylent.test",
      passwordHash,
      adminEmail: "admin@apex.skylent.test",
      teacherEmail: "teacher@apex.skylent.test",
      studentEmail: "student@apex.skylent.test",
    }),
    seedExtraCollege({
      name: "Nimbus Business School",
      slug: "nimbus-business",
      email: "office@nimbus.skylent.test",
      passwordHash,
      adminEmail: "admin@nimbus.skylent.test",
      teacherEmail: "teacher@nimbus.skylent.test",
      studentEmail: "student@nimbus.skylent.test",
    }),
    seedExtraCollege({
      name: "Harbor Polytechnic",
      slug: "harbor-polytechnic",
      email: "office@harbor.skylent.test",
      passwordHash,
      adminEmail: "admin@harbor.skylent.test",
      teacherEmail: "teacher@harbor.skylent.test",
      studentEmail: "student@harbor.skylent.test",
    }),
  ]);

  console.log("Demo seed complete.");
  console.table([
    { role: "Super Admin", email: superAdmin.email, password },
    { role: "Admin", email: admin.email, password },
    { role: "Teacher", email: teacher.email, password },
    { role: "Student (Section D)", email: student.email, password, name: student.name },
    {
      role: "Student (Section D)",
      email: satvik.email,
      password,
      name: satvik.name,
    },
    {
      role: "Student (Section E — other class)",
      email: otherStudent.email,
      password,
      name: otherStudent.name,
    },
    {
      role: "Open Student (no college)",
      email: openStudent.email,
      password,
      name: openStudent.name,
    },
    { role: "Parent", email: parent.email, password },
    ...extraTenants.flatMap((tenant) => [
      { role: `${tenant.name} Admin`, email: tenant.adminEmail, password },
      { role: `${tenant.name} Teacher`, email: tenant.teacherEmail, password },
      { role: `${tenant.name} Student`, email: tenant.studentEmail, password },
    ]),
  ]);
  console.log("\n── Certificate allotment demo ──");
  console.log(`1) ${pythonCert.title}`);
  console.log("   Enrolled: Satvik ONLY (not Demo Student, not Section E)");
  console.log(`2) ${gitCert.title}`);
  console.log("   Enrolled: Satvik + Demo Student (both Section D)");
  console.log("   NOT enrolled: Other Class Student (Section E)");
  console.log(`3) ${webCertOffering.title}`);
  console.log("   Enrolled: Satvik + Demo Student");
  console.log(`4) ${openCert.title}`);
  console.log("   Enrolled: Open Learner ONLY (open@demo.skylent.test)");
  console.log("\nHow allotment works: CourseEnrollment is per student.");
  console.log("  Admin can enroll selected students OR use “Enroll batch” for whole class.");
  console.log("  Students only see certificate courses they are enrolled in.");
  console.log("  Open students see only enrolled CERTIFICATE courses (no academics).");
  console.log("\n── Webinar funnel demo ──");
  console.log(`Public page: /webinars (slug: ${webinar.slug})`);
  console.log("Admin: /platform/webinars (super admin)");
  console.log("Payment: mock mode unless RAZORPAY_KEY_ID/SECRET set");
}

async function seedVirtualLabs() {
  await prisma.virtualLab.upsert({
    where: { slug: "python-first-function" },
    update: {
      title: "Python: Write your first function",
      description: "Practice defining a function, returning a value, and printing the result.",
      language: VirtualLabLanguage.PYTHON,
      instructions: "Complete greet(name) so it returns a friendly greeting. Run the code and check the output.",
      starterCode: "def greet(name):\n    # Return a greeting for the learner\n    pass\n\nprint(greet(\"Skylent\"))",
      visibleChecks: [{ type: "contains", value: "Hello, Skylent" }],
      status: VirtualLabStatus.PUBLISHED,
      sortOrder: 0,
    },
    create: {
      slug: "python-first-function",
      title: "Python: Write your first function",
      description: "Practice defining a function, returning a value, and printing the result.",
      language: VirtualLabLanguage.PYTHON,
      instructions: "Complete greet(name) so it returns a friendly greeting. Run the code and check the output.",
      starterCode: "def greet(name):\n    # Return a greeting for the learner\n    pass\n\nprint(greet(\"Skylent\"))",
      visibleChecks: [{ type: "contains", value: "Hello, Skylent" }],
      status: VirtualLabStatus.PUBLISHED,
      sortOrder: 0,
    },
  });

  await prisma.virtualLab.upsert({
    where: { slug: "sql-filter-students" },
    update: {
      title: "SQL: Filter learners by score",
      description: "Use SELECT and WHERE to find learners who passed an assessment.",
      language: VirtualLabLanguage.SQL,
      instructions: "Query the learners table and return name and score for learners with a score of 60 or more.",
      starterCode: "SELECT name, score\nFROM learners\nWHERE score >= 60\nORDER BY score DESC;",
      datasetDefinition: {
        tables: {
          learners: {
            columns: ["id INTEGER", "name TEXT", "score INTEGER"],
            rows: [[1, "Asha", 82], [2, "Rohan", 54], [3, "Meera", 91], [4, "Kabir", 67]],
          },
        },
      },
      visibleChecks: [{ type: "rows", count: 3 }],
      status: VirtualLabStatus.PUBLISHED,
      sortOrder: 1,
    },
    create: {
      slug: "sql-filter-students",
      title: "SQL: Filter learners by score",
      description: "Use SELECT and WHERE to find learners who passed an assessment.",
      language: VirtualLabLanguage.SQL,
      instructions: "Query the learners table and return name and score for learners with a score of 60 or more.",
      starterCode: "SELECT name, score\nFROM learners\nWHERE score >= 60\nORDER BY score DESC;",
      datasetDefinition: {
        tables: {
          learners: {
            columns: ["id INTEGER", "name TEXT", "score INTEGER"],
            rows: [[1, "Asha", 82], [2, "Rohan", 54], [3, "Meera", 91], [4, "Kabir", 67]],
          },
        },
      },
      visibleChecks: [{ type: "rows", count: 3 }],
      status: VirtualLabStatus.PUBLISHED,
      sortOrder: 1,
    },
  });
}

/** Create a certificate offering + section videos + selective enrollments. */
async function seedCertificateCourse(input: {
  organizationId: string;
  programId: string;
  batchId: string;
  semesterId: string;
  academicYearId: string;
  facultyId: string;
  subjectCode: string;
  subjectName: string;
  offeringTitle: string;
  shortName: string;
  certificateTitle: string;
  imageUrl?: string;
  sectionId: string;
  sectionTitle: string;
  videos: Array<{ title: string; streamUrl: string; durationSec: number }>;
  /** Explicit student IDs — not the whole batch unless you pass every batch student. */
  enrollStudentIds: string[];
}) {
  const subject = await prisma.subject.upsert({
    where: {
      code_organizationId: {
        code: input.subjectCode,
        organizationId: input.organizationId,
      },
    },
    update: {
      name: input.subjectName,
      isActive: true,
    },
    create: {
      name: input.subjectName,
      code: input.subjectCode,
      credits: 2,
      type: SubjectType.THEORY,
      organizationId: input.organizationId,
      isActive: true,
    },
  });

  await prisma.facultySubject.upsert({
    where: {
      userId_subjectId: {
        userId: input.facultyId,
        subjectId: subject.id,
      },
    },
    update: {},
    create: {
      userId: input.facultyId,
      subjectId: subject.id,
    },
  });

  await prisma.batchSubject.upsert({
    where: {
      batchId_subjectId: {
        batchId: input.batchId,
        subjectId: subject.id,
      },
    },
    update: {},
    create: {
      batchId: input.batchId,
      subjectId: subject.id,
    },
  });

  const offering = await prisma.courseOffering.upsert({
    where: {
      subjectId_batchId_semesterId_academicYearId_component_mode: {
        subjectId: subject.id,
        batchId: input.batchId,
        semesterId: input.semesterId,
        academicYearId: input.academicYearId,
        component: CourseComponent.THEORY,
        mode: CourseMode.CERTIFICATE,
      },
    },
    update: {
      title: input.offeringTitle,
      shortName: input.shortName,
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.CERTIFICATE,
      isCertificateEnabled: true,
      minWatchPct: 90,
      certificateTitle: input.certificateTitle,
      imageUrl: input.imageUrl ?? COURSE_IMAGES.learning,
      programId: input.programId,
      organizationId: input.organizationId,
    },
    create: {
      organizationId: input.organizationId,
      subjectId: subject.id,
      programId: input.programId,
      batchId: input.batchId,
      semesterId: input.semesterId,
      academicYearId: input.academicYearId,
      title: input.offeringTitle,
      shortName: input.shortName,
      component: CourseComponent.THEORY,
      credit: 2,
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.CERTIFICATE,
      isCertificateEnabled: true,
      minWatchPct: 90,
      certificateTitle: input.certificateTitle,
      imageUrl: input.imageUrl ?? COURSE_IMAGES.learning,
    },
  });

  await prisma.teachingAssignment.upsert({
    where: {
      courseOfferingId_facultyId_role: {
        courseOfferingId: offering.id,
        facultyId: input.facultyId,
        role: TeachingAssignmentRole.PRIMARY,
      },
    },
    update: {},
    create: {
      organizationId: input.organizationId,
      courseOfferingId: offering.id,
      facultyId: input.facultyId,
      role: TeachingAssignmentRole.PRIMARY,
    },
  });

  // Selective enrollment only — never auto-enrolls other batches
  for (const studentId of input.enrollStudentIds) {
    await prisma.courseEnrollment.upsert({
      where: {
        studentId_courseOfferingId: {
          studentId,
          courseOfferingId: offering.id,
        },
      },
      update: { status: CourseEnrollmentStatus.ACTIVE },
      create: {
        organizationId: input.organizationId,
        studentId,
        courseOfferingId: offering.id,
        status: CourseEnrollmentStatus.ACTIVE,
      },
    });
  }

  const section = await prisma.contentSection.upsert({
    where: { id: input.sectionId },
    update: {
      title: input.sectionTitle,
      description: "Watch all videos to unlock the certificate",
      isPublished: true,
      courseOfferingId: offering.id,
      organizationId: input.organizationId,
    },
    create: {
      id: input.sectionId,
      organizationId: input.organizationId,
      courseOfferingId: offering.id,
      title: input.sectionTitle,
      description: "Watch all videos to unlock the certificate",
      position: 0,
      isPublished: true,
    },
  });

  const itemCount = await prisma.item.count({ where: { sectionId: section.id } });
  if (itemCount === 0) {
    for (let i = 0; i < input.videos.length; i++) {
      const v = input.videos[i]!;
      const video = await prisma.video.create({
        data: {
          organizationId: input.organizationId,
          courseOfferingId: offering.id,
          streamUrl: v.streamUrl,
          durationSec: v.durationSec,
          provider: "youtube",
        },
      });
      await prisma.item.create({
        data: {
          organizationId: input.organizationId,
          sectionId: section.id,
          courseOfferingId: offering.id,
          subjectId: subject.id,
          type: ItemType.VIDEO,
          title: v.title,
          videoId: video.id,
          position: i,
          durationMin: Math.max(1, Math.ceil(v.durationSec / 60)),
          isPublished: true,
          isMandatory: true,
        },
      });
    }
  }

  return offering;
}

async function seedExtraCollege(input: {
  name: string;
  slug: string;
  email: string;
  passwordHash: string;
  adminEmail: string;
  teacherEmail: string;
  studentEmail: string;
}) {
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
    passwordHash: input.passwordHash,
    organizationId: organization.id,
    designation: "College Admin",
    department: "Administration",
  });
  const teacher = await upsertUser({
    name: `${input.name} Teacher`,
    email: input.teacherEmail,
    role: UserRole.FACULTY,
    passwordHash: input.passwordHash,
    organizationId: organization.id,
    designation: "Faculty",
    department: "Academics",
  });
  const student = await upsertUser({
    name: `${input.name} Student`,
    email: input.studentEmail,
    role: UserRole.STUDENT,
    passwordHash: input.passwordHash,
    organizationId: organization.id,
    enrollmentNo: `${input.slug.toUpperCase()}-001`,
  });
  await seedVisibleCollegePack(prisma, {
    organizationId: organization.id,
    teacherId: teacher.id,
    studentId: student.id,
  });

  return {
    name: input.name,
    slug: input.slug,
    id: organization.id,
    adminEmail: input.adminEmail,
    teacherEmail: input.teacherEmail,
    studentEmail: input.studentEmail,
  };
}

async function upsertUser(input: {
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  organizationId: string | null;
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
