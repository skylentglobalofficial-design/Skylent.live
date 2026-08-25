import {
  AssessmentComponentType,
  ExamKind,
  ExamStatus,
  QuestionType,
  ResultDeclarationScope,
  ResultDeclarationStatus,
  SubmissionStatus,
  UserRole,
} from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type QuestionInput = {
  questionText: string;
  type?: QuestionType;
  options?: string[];
  correctAnswer: string;
  points?: number;
  orderIndex?: number;
};

type AnswerInput = {
  questionId: string;
  answer: string;
};

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function shuffle<T>(items: T[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function assertExamIsOpen(exam: {
  status: ExamStatus;
  opensAt: Date | null;
  closesAt: Date | null;
}) {
  const now = new Date();

  if (exam.status !== ExamStatus.PUBLISHED) {
    throw ApiError.badRequest("Exam is not published");
  }
  if (exam.opensAt && exam.opensAt > now) {
    throw ApiError.badRequest("Exam has not opened yet");
  }
  if (exam.closesAt && exam.closesAt < now) {
    throw ApiError.badRequest("Exam is closed");
  }
}

export async function createExamWithQuestions(input: {
  organizationId: string;
  createdBy: string;
  courseOfferingId: string;
  title: string;
  kind?: ExamKind;
  assessmentComponentId?: string;
  duration: number;
  opensAt?: Date;
  closesAt?: Date;
  dueDate: Date;
  maxAttempts?: number;
  randomizeQuestions?: boolean;
  showScoreImmediately?: boolean;
  status?: ExamStatus;
  questions: QuestionInput[];
}) {
  const courseOffering = await prisma.courseOffering.findFirst({
    where: { id: input.courseOfferingId, organizationId: input.organizationId },
    select: { subjectId: true, batchId: true },
  });

  if (!courseOffering) {
    throw ApiError.notFound("Course offering not found");
  }

  if (input.questions.length === 0) {
    throw ApiError.badRequest("At least one question is required");
  }

  return prisma.exam.create({
    data: {
      title: input.title,
      kind: input.kind ?? ExamKind.EXAM,
      courseOfferingId: input.courseOfferingId,
      subjectId: courseOffering.subjectId,
      batchId: courseOffering.batchId,
      organizationId: input.organizationId,
      assessmentComponentId: input.assessmentComponentId,
      createdBy: input.createdBy,
      duration: input.duration,
      opensAt: input.opensAt,
      closesAt: input.closesAt,
      dueDate: input.dueDate,
      maxAttempts: input.maxAttempts ?? 1,
      randomizeQuestions: input.randomizeQuestions ?? false,
      showScoreImmediately: input.showScoreImmediately ?? false,
      status: input.status ?? ExamStatus.DRAFT,
      questions: {
        create: input.questions.map((question, index) => {
          const options = (question.options ?? []).map((option) => option.trim()).filter(Boolean);
          const requestedAnswer = question.correctAnswer.trim();
          const correctAnswer = options.find(
            (option) => option.toLocaleLowerCase() === requestedAnswer.toLocaleLowerCase()
          ) ?? "";
          const distinctOptions = new Set(options.map((option) => option.toLocaleLowerCase()));

          if (
            options.length < 2 ||
            distinctOptions.size !== options.length ||
            !correctAnswer
          ) {
            throw ApiError.badRequest("Each MCQ must have distinct options and exactly one valid correct answer");
          }

          return {
            questionText: question.questionText.trim(),
            type: question.type ?? QuestionType.MCQ,
            options,
            correctAnswer,
            points: question.points ?? 1,
            orderIndex: question.orderIndex ?? index,
          };
        }),
      },
    },
    include: {
      questions: { orderBy: { orderIndex: "asc" } },
    },
  });
}

export async function startExamAttempt(input: {
  organizationId: string;
  examId: string;
  studentId: string;
}) {
  const exam = await prisma.exam.findFirst({
    where: { id: input.examId, organizationId: input.organizationId },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
        select: { id: true },
      },
    },
  });

  if (!exam) {
    throw ApiError.notFound("Exam not found");
  }

  assertExamIsOpen(exam);

  const enrollment = await prisma.courseEnrollment.findUnique({
    where: {
      studentId_courseOfferingId: {
        studentId: input.studentId,
        courseOfferingId: exam.courseOfferingId,
      },
    },
  });

  if (!enrollment) {
    throw ApiError.forbidden("Student is not enrolled in this course");
  }

  const attemptCount = await prisma.submission.count({
    where: {
      examId: input.examId,
      studentId: input.studentId,
      status: { not: SubmissionStatus.CANCELLED },
    },
  });

  if (attemptCount >= exam.maxAttempts) {
    throw ApiError.badRequest("Maximum attempts reached");
  }

  const orderedQuestions = exam.randomizeQuestions ? shuffle(exam.questions) : exam.questions;

  return prisma.submission.create({
    data: {
      examId: input.examId,
      studentId: input.studentId,
      attemptNo: attemptCount + 1,
      status: SubmissionStatus.STARTED,
      questionOrder: orderedQuestions.map((question) => question.id),
    },
  });
}

export async function getExamAttemptView(input: {
  organizationId: string;
  examId: string;
  submissionId: string;
  studentId: string;
}) {
  const submission = await prisma.submission.findFirst({
    where: {
      id: input.submissionId,
      examId: input.examId,
      studentId: input.studentId,
      exam: { organizationId: input.organizationId },
    },
    include: {
      exam: {
        include: {
          questions: true,
        },
      },
    },
  });

  if (!submission) {
    throw ApiError.notFound("Attempt not found");
  }

  assertExamIsOpen(submission.exam);

  const questionsById = new Map(submission.exam.questions.map((question) => [question.id, question]));

  return {
    attempt: {
      id: submission.id,
      attemptNo: submission.attemptNo,
      startedAt: submission.startedAt,
      duration: submission.exam.duration,
    },
    exam: {
      id: submission.exam.id,
      title: submission.exam.title,
      kind: submission.exam.kind,
      questions: submission.questionOrder
        .map((questionId) => questionsById.get(questionId))
        .filter(Boolean)
        .map((question) => ({
          id: question!.id,
          questionText: question!.questionText,
          type: question!.type,
          options: question!.options,
          points: question!.points,
        })),
    },
  };
}

export async function submitExamAttempt(input: {
  organizationId: string;
  examId: string;
  submissionId: string;
  studentId: string;
  answers: AnswerInput[];
}) {
  const submission = await prisma.submission.findFirst({
    where: {
      id: input.submissionId,
      examId: input.examId,
      studentId: input.studentId,
      exam: { organizationId: input.organizationId },
    },
    include: {
      exam: {
        include: {
          questions: true,
        },
      },
    },
  });

  if (!submission) {
    throw ApiError.notFound("Attempt not found");
  }
  if (submission.status !== SubmissionStatus.STARTED) {
    throw ApiError.badRequest("Attempt is already submitted");
  }

  const questionById = new Map(submission.exam.questions.map((question) => [question.id, question]));
  let score = 0;
  let allAutoEvaluated = true;

  const answerRows = input.answers.map((answer) => {
    const question = questionById.get(answer.questionId);
    if (!question) {
      throw ApiError.badRequest("Invalid question in submission");
    }

    const isObjective =
      question.type === QuestionType.MCQ || question.type === QuestionType.TRUE_FALSE;
    const isCorrect = isObjective ? answer.answer === question.correctAnswer : null;
    const pointsAwarded = isCorrect ? question.points : isObjective ? 0 : null;

    if (!isObjective) {
      allAutoEvaluated = false;
    }
    if (pointsAwarded) {
      score += pointsAwarded;
    }

    return {
      submissionId: submission.id,
      questionId: answer.questionId,
      answer: answer.answer,
      isCorrect,
      pointsAwarded,
    };
  });

  return prisma.$transaction(async (tx) => {
    await tx.submissionAnswer.createMany({
      data: answerRows,
    });

    return tx.submission.update({
      where: { id: submission.id },
      data: {
        status: allAutoEvaluated ? SubmissionStatus.EVALUATED : SubmissionStatus.SUBMITTED,
        score: allAutoEvaluated ? score : null,
        submittedAt: new Date(),
        evaluatedAt: allAutoEvaluated ? new Date() : null,
      },
      include: {
        answers: true,
      },
    });
  });
}

export async function createAssessmentComponent(input: {
  organizationId: string;
  courseOfferingId: string;
  name: string;
  type: AssessmentComponentType;
  maxMarks: number;
  weightage?: number;
}) {
  return prisma.assessmentComponent.create({
    data: input,
  });
}

async function assertCanManageComponent(input: {
  organizationId: string;
  componentId: string;
  actor: Actor;
}) {
  const component = await prisma.assessmentComponent.findFirst({
    where: { id: input.componentId, organizationId: input.organizationId },
    include: {
      courseOffering: {
        select: {
          teachingAssignments: {
            where: { facultyId: input.actor.id },
            select: { id: true },
          },
        },
      },
    },
  });

  if (!component) {
    throw ApiError.notFound("Assessment component not found");
  }

  if (input.actor.role === UserRole.SUPER_ADMIN || input.actor.role === UserRole.ORG_ADMIN) {
    return component;
  }

  if (input.actor.role === UserRole.FACULTY && component.courseOffering.teachingAssignments.length > 0) {
    return component;
  }

  throw ApiError.forbidden("Faculty is not assigned to this component");
}

export async function upsertStudentMarks(input: {
  organizationId: string;
  componentId: string;
  actor: Actor;
  marks: Array<{
    studentId: string;
    marks?: number;
    grade?: string;
    remarks?: string;
  }>;
}) {
  await assertCanManageComponent(input);

  if (input.marks.length === 0) {
    throw ApiError.badRequest("At least one mark row is required");
  }

  return prisma.$transaction(
    input.marks.map((mark) =>
      prisma.studentMark.upsert({
        where: {
          componentId_studentId: {
            componentId: input.componentId,
            studentId: mark.studentId,
          },
        },
        create: {
          organizationId: input.organizationId,
          componentId: input.componentId,
          studentId: mark.studentId,
          marks: mark.marks,
          grade: mark.grade,
          remarks: mark.remarks,
          uploadedById: input.actor.id,
        },
        update: {
          marks: mark.marks,
          grade: mark.grade,
          remarks: mark.remarks,
          uploadedById: input.actor.id,
        },
      })
    )
  );
}

export async function getStudentScoreReport(input: {
  organizationId: string;
  studentId: string;
  courseOfferingId?: string;
}) {
  return prisma.resultDeclaration.findMany({
    where: {
      organizationId: input.organizationId,
      status: ResultDeclarationStatus.PUBLISHED,
      courseOfferingId: input.courseOfferingId,
      marks: { some: { studentId: input.studentId } },
    },
    orderBy: { publishedAt: "desc" },
    include: {
      courseOffering: {
        select: {
          id: true,
          title: true,
          subject: { select: { code: true, name: true } },
          semester: { select: { name: true } },
        },
      },
      components: {
        include: {
          component: true,
        },
      },
      marks: {
        where: { studentId: input.studentId },
        include: {
          component: true,
        },
      },
    },
  });
}

export function listResultDeclarations(input: {
  organizationId: string;
  courseOfferingId?: string;
  status?: ResultDeclarationStatus;
}) {
  return prisma.resultDeclaration.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      status: input.status,
    },
    orderBy: { createdAt: "desc" },
    include: {
      courseOffering: { select: { id: true, title: true } },
      publishedBy: { select: { id: true, name: true, email: true } },
      components: { include: { component: true } },
    },
  });
}

export async function createResultDeclaration(input: {
  organizationId: string;
  title: string;
  scope: ResultDeclarationScope;
  courseOfferingId?: string;
  batchId?: string;
  semesterId?: string;
  academicYearId?: string;
  componentIds: string[];
}) {
  return prisma.resultDeclaration.create({
    data: {
      organizationId: input.organizationId,
      title: input.title,
      scope: input.scope,
      courseOfferingId: input.courseOfferingId,
      batchId: input.batchId,
      semesterId: input.semesterId,
      academicYearId: input.academicYearId,
      components: {
        create: input.componentIds.map((componentId) => ({ componentId })),
      },
    },
    include: {
      components: true,
    },
  });
}

export async function publishResultDeclaration(input: {
  organizationId: string;
  declarationId: string;
  publishedById: string;
}) {
  const declaration = await prisma.resultDeclaration.findFirst({
    where: {
      id: input.declarationId,
      organizationId: input.organizationId,
      status: ResultDeclarationStatus.DRAFT,
    },
    include: { components: true },
  });

  if (!declaration) {
    throw ApiError.notFound("Draft result declaration not found");
  }

  const componentIds = declaration.components.map((component) => component.componentId);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    await tx.studentMark.updateMany({
      where: {
        organizationId: input.organizationId,
        componentId: { in: componentIds },
      },
      data: {
        resultDeclarationId: input.declarationId,
        publishedAt: now,
      },
    });

    return tx.resultDeclaration.update({
      where: { id: input.declarationId },
      data: {
        status: ResultDeclarationStatus.PUBLISHED,
        publishedAt: now,
        publishedById: input.publishedById,
      },
      include: {
        components: true,
      },
    });
  });
}
