import {
  AcademicYearStatus,
  AssignmentStatus,
  CourseComponent,
  CourseEnrollmentStatus,
  CourseMode,
  CourseOfferingStatus,
  ExamKind,
  ExamStatus,
  ItemType,
  ProgramVisibility,
  SemesterStatus,
  TeachingAssignmentRole,
  type PrismaClient,
} from "@prisma/client";

type Db = PrismaClient;

async function academicYear(db: Db, organizationId: string) {
  const existing = await db.academicYear.findFirst({
    where: { organizationId, name: "2025-2026" },
  });
  if (existing) return existing;
  return db.academicYear.create({
    data: {
      organizationId,
      name: "2025-2026",
      fromDate: new Date("2025-07-01T00:00:00.000Z"),
      toDate: new Date("2026-06-30T23:59:59.999Z"),
      status: AcademicYearStatus.ACTIVE,
    },
  });
}

async function semester(db: Db, organizationId: string, academicYearId: string) {
  const existing = await db.semester.findFirst({
    where: { organizationId, academicYearId, name: "Semester IV" },
  });
  if (existing) return existing;
  return db.semester.create({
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

export async function seedModuleSyllabus(
  db: Db,
  input: {
    organizationId: string;
    courseOfferingId: string;
    subjectId: string;
    batchId: string;
    createdBy: string;
    sectionTitle?: string;
  }
) {
  const dueDate = new Date(Date.now() + 21 * 24 * 60 * 60 * 1000);
  const sectionTitle = input.sectionTitle || "Module 1";
  const existingSection = await db.contentSection.findFirst({
    where: { courseOfferingId: input.courseOfferingId, title: sectionTitle },
  });
  const section = existingSection
    ? await db.contentSection.update({
        where: { id: existingSection.id },
        data: {
          description: "Video, notes, quiz and assignment in order.",
          isPublished: true,
        },
      })
    : await db.contentSection.create({
        data: {
          organizationId: input.organizationId,
          courseOfferingId: input.courseOfferingId,
          title: sectionTitle,
          description: "Video, notes, quiz and assignment in order.",
          position: 0,
          isPublished: true,
        },
      });

  const items = await db.item.findMany({
    where: { sectionId: section.id },
    select: { type: true, title: true },
  });
  const hasType = (type: ItemType) => items.some((item) => item.type === type);

  if (!hasType(ItemType.VIDEO)) {
    const video = await db.video.create({
      data: {
        organizationId: input.organizationId,
        courseOfferingId: input.courseOfferingId,
        streamUrl: "https://www.youtube.com/watch?v=aircAruvnKk",
        durationSec: 1140,
        provider: "youtube",
      },
    });
    await db.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: section.id,
        courseOfferingId: input.courseOfferingId,
        subjectId: input.subjectId,
        type: ItemType.VIDEO,
        title: "Lecture video",
        videoId: video.id,
        position: 0,
        durationMin: 19,
        isPublished: true,
        isMandatory: true,
      },
    });
  }

  if (!hasType(ItemType.TEXT) && !hasType(ItemType.FILE)) {
    await db.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: section.id,
        courseOfferingId: input.courseOfferingId,
        subjectId: input.subjectId,
        type: ItemType.TEXT,
        title: "Reading notes (PDF)",
        bodyText: "Read these notes, then take the quiz and submit the assignment.",
        position: 1,
        isPublished: true,
        isMandatory: true,
      },
    });
  }

  if (!hasType(ItemType.QUIZ)) {
    const exam = await db.exam.create({
      data: {
        title: "Module 1 quiz",
        kind: ExamKind.QUIZ,
        courseOfferingId: input.courseOfferingId,
        subjectId: input.subjectId,
        batchId: input.batchId,
        organizationId: input.organizationId,
        createdBy: input.createdBy,
        duration: 20,
        dueDate,
        status: ExamStatus.PUBLISHED,
        maxAttempts: 2,
        showScoreImmediately: true,
      },
    });
    await db.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: section.id,
        courseOfferingId: input.courseOfferingId,
        subjectId: input.subjectId,
        type: ItemType.QUIZ,
        title: "Module 1 quiz",
        examId: exam.id,
        position: 2,
        isPublished: true,
        isMandatory: true,
      },
    });
  }

  if (!hasType(ItemType.ASSIGNMENT)) {
    const assignment = await db.assignment.create({
      data: {
        title: "Module 1 assignment",
        description: "Submit a one-page summary of the lecture.",
        courseOfferingId: input.courseOfferingId,
        subjectId: input.subjectId,
        batchId: input.batchId,
        organizationId: input.organizationId,
        createdBy: input.createdBy,
        dueDate,
        maxMarks: 20,
        status: AssignmentStatus.PUBLISHED,
      },
    });
    await db.item.create({
      data: {
        organizationId: input.organizationId,
        sectionId: section.id,
        courseOfferingId: input.courseOfferingId,
        subjectId: input.subjectId,
        type: ItemType.ASSIGNMENT,
        title: "Module 1 assignment",
        assignmentId: assignment.id,
        position: 3,
        isPublished: true,
        isMandatory: true,
      },
    });
  }

  return section;
}

export async function seedVisibleCollegePack(
  db: Db,
  input: {
    organizationId: string;
    teacherId: string;
    studentId: string;
    subjectName?: string;
    subjectCode?: string;
    driveTitle?: string;
    companyName?: string;
  }
) {
  const subjectName = input.subjectName || "Data Analytics";
  const subjectCode = input.subjectCode || "DA101";
  const year = await academicYear(db, input.organizationId);
  const term = await semester(db, input.organizationId, year.id);
  const program = await db.program.upsert({
    where: {
      code_organizationId: { code: "BTECH-CSE", organizationId: input.organizationId },
    },
    update: { name: "Bachelor of Technology - Computer Science" },
    create: {
      organizationId: input.organizationId,
      name: "Bachelor of Technology - Computer Science",
      code: "BTECH-CSE",
      category: "Engineering",
      durationYears: 4,
      totalSemesters: 8,
      visibility: ProgramVisibility.PRIVATE,
    },
  });
  const batch = await db.batch.upsert({
    where: {
      name_organizationId_academicYearId: {
        name: "Section A",
        organizationId: input.organizationId,
        academicYearId: year.id,
      },
    },
    update: { currentSemesterId: term.id },
    create: {
      name: "Section A",
      organizationId: input.organizationId,
      programId: program.id,
      academicYearId: year.id,
      currentSemesterId: term.id,
      classTeacherId: input.teacherId,
    },
  });

  await db.user.update({
    where: { id: input.studentId },
    data: { batchId: batch.id },
  });

  const subject = await db.subject.upsert({
    where: {
      code_organizationId: { code: subjectCode, organizationId: input.organizationId },
    },
    update: { name: subjectName, isActive: true },
    create: {
      organizationId: input.organizationId,
      name: subjectName,
      code: subjectCode,
      credits: 3,
    },
  });

  await db.batchSubject.upsert({
    where: { batchId_subjectId: { batchId: batch.id, subjectId: subject.id } },
    update: {},
    create: { batchId: batch.id, subjectId: subject.id },
  });

  const offering = await db.courseOffering.upsert({
    where: {
      subjectId_batchId_semesterId_academicYearId_component_mode: {
        subjectId: subject.id,
        batchId: batch.id,
        semesterId: term.id,
        academicYearId: year.id,
        component: CourseComponent.THEORY,
        mode: CourseMode.ACADEMIC,
      },
    },
    update: {
      title: `${subjectName} Section A`,
      status: CourseOfferingStatus.PUBLISHED,
    },
    create: {
      organizationId: input.organizationId,
      subjectId: subject.id,
      programId: program.id,
      batchId: batch.id,
      semesterId: term.id,
      academicYearId: year.id,
      title: `${subjectName} Section A`,
      shortName: subjectCode,
      component: CourseComponent.THEORY,
      credit: 3,
      status: CourseOfferingStatus.PUBLISHED,
      mode: CourseMode.ACADEMIC,
    },
  });

  await db.teachingAssignment.upsert({
    where: {
      courseOfferingId_facultyId_role: {
        courseOfferingId: offering.id,
        facultyId: input.teacherId,
        role: TeachingAssignmentRole.PRIMARY,
      },
    },
    update: {},
    create: {
      organizationId: input.organizationId,
      courseOfferingId: offering.id,
      facultyId: input.teacherId,
      role: TeachingAssignmentRole.PRIMARY,
    },
  });

  await db.courseEnrollment.upsert({
    where: {
      studentId_courseOfferingId: {
        studentId: input.studentId,
        courseOfferingId: offering.id,
      },
    },
    update: { status: CourseEnrollmentStatus.ACTIVE },
    create: {
      organizationId: input.organizationId,
      studentId: input.studentId,
      courseOfferingId: offering.id,
      status: CourseEnrollmentStatus.ACTIVE,
    },
  });

  await seedModuleSyllabus(db, {
    organizationId: input.organizationId,
    courseOfferingId: offering.id,
    subjectId: subject.id,
    batchId: batch.id,
    createdBy: input.teacherId,
    sectionTitle: "Module 1",
  });

  const companyName = input.companyName || "Skyline Analytics";
  let company = await db.company.findFirst({ where: { name: companyName } });
  if (!company) {
    company = await db.company.create({
      data: { name: companyName, industry: "Technology" },
    });
  }

  const driveTitle = input.driveTitle || `${companyName} campus drive`;
  const existingDrive = await db.placementDrive.findFirst({
    where: { organizationId: input.organizationId, title: driveTitle },
  });
  if (!existingDrive) {
    await db.placementDrive.create({
      data: {
        title: driveTitle,
        companyId: company.id,
        organizationId: input.organizationId,
        description: "On-campus hiring for final-year students.",
        driveDate: new Date("2026-09-15T04:30:00.000Z"),
        lastApplyDate: new Date("2026-09-10T18:29:00.000Z"),
        ctc: "8 LPA",
        jobRoles: {
          create: [{ title: "Analyst intern", openings: 12 }],
        },
      },
    });
  }

  return offering;
}
