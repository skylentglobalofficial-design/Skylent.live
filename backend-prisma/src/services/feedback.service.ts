import {
  FeedbackAudience,
  FeedbackFormStatus,
  FeedbackQuestionType,
  Prisma,
  UserRole,
} from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

type FeedbackAnswerInput = {
  questionId: string;
  textValue?: string;
  values?: string[];
  rating?: number;
};

function isOrgManager(actor: Actor) {
  return actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.ORG_ADMIN;
}

function activeWindowWhere(now = new Date()): Prisma.FeedbackFormWhereInput {
  return {
    status: FeedbackFormStatus.PUBLISHED,
    AND: [
      { OR: [{ opensAt: null }, { opensAt: { lte: now } }] },
      { OR: [{ closesAt: null }, { closesAt: { gte: now } }] },
    ],
  };
}

async function getActorAcademicContext(organizationId: string, actor: Actor) {
  return prisma.user.findFirst({
    where: { id: actor.id, organizationId },
    select: {
      id: true,
      role: true,
      batchId: true,
      batch: { select: { programId: true } },
      teachingAssignments: { select: { courseOfferingId: true } },
      courseEnrollments: { select: { courseOfferingId: true } },
    },
  });
}

function audienceWhereForUser(user: Awaited<ReturnType<typeof getActorAcademicContext>>) {
  if (!user) {
    return [];
  }

  const filters: Prisma.FeedbackFormWhereInput[] = [{ audience: FeedbackAudience.ALL }];

  if (user.role === UserRole.STUDENT) {
    filters.push({ audience: FeedbackAudience.STUDENTS });
    if (user.batchId) {
      filters.push({ audience: FeedbackAudience.SPECIFIC_BATCH, targetId: user.batchId });
    }
    if (user.batch?.programId) {
      filters.push({ audience: FeedbackAudience.SPECIFIC_PROGRAM, targetId: user.batch.programId });
    }
    const enrolledCourseIds = user.courseEnrollments.map((enrollment) => enrollment.courseOfferingId);
    if (enrolledCourseIds.length) {
      filters.push({
        audience: FeedbackAudience.COURSE_OFFERING,
        courseOfferingId: { in: enrolledCourseIds },
      });
    }
  }

  if (user.role === UserRole.FACULTY) {
    filters.push({ audience: FeedbackAudience.FACULTY });
    const assignedCourseIds = user.teachingAssignments.map((assignment) => assignment.courseOfferingId);
    if (assignedCourseIds.length) {
      filters.push({
        audience: FeedbackAudience.COURSE_OFFERING,
        courseOfferingId: { in: assignedCourseIds },
      });
    }
  }

  if (user.role === UserRole.ORG_ADMIN) {
    filters.push({ audience: FeedbackAudience.ORG_ADMINS });
  }

  return filters;
}

async function assertCanManageFeedback(input: {
  organizationId: string;
  actor: Actor;
  courseOfferingId?: string;
}) {
  if (isOrgManager(input.actor)) {
    return;
  }

  if (!input.courseOfferingId || input.actor.role !== UserRole.FACULTY) {
    throw ApiError.forbidden("Only admins or assigned faculty can manage feedback forms");
  }

  const assignment = await prisma.teachingAssignment.findFirst({
    where: {
      organizationId: input.organizationId,
      facultyId: input.actor.id,
      courseOfferingId: input.courseOfferingId,
    },
    select: { id: true },
  });

  if (!assignment) {
    throw ApiError.forbidden("Faculty is not assigned to this course offering");
  }
}

async function assertValidFeedbackTarget(input: {
  organizationId: string;
  audience: FeedbackAudience;
  targetId?: string;
  courseOfferingId?: string;
}) {
  if (input.audience === FeedbackAudience.SPECIFIC_BATCH) {
    if (!input.targetId) {
      throw ApiError.badRequest("targetId is required for batch feedback");
    }
    const batch = await prisma.batch.findFirst({
      where: { id: input.targetId, organizationId: input.organizationId },
      select: { id: true },
    });
    if (!batch) {
      throw ApiError.notFound("Target batch not found");
    }
  }

  if (input.audience === FeedbackAudience.SPECIFIC_PROGRAM) {
    if (!input.targetId) {
      throw ApiError.badRequest("targetId is required for program feedback");
    }
    const program = await prisma.program.findFirst({
      where: { id: input.targetId, organizationId: input.organizationId },
      select: { id: true },
    });
    if (!program) {
      throw ApiError.notFound("Target program not found");
    }
  }

  if (input.audience === FeedbackAudience.COURSE_OFFERING) {
    if (!input.courseOfferingId) {
      throw ApiError.badRequest("courseOfferingId is required for course feedback");
    }
    const courseOffering = await prisma.courseOffering.findFirst({
      where: { id: input.courseOfferingId, organizationId: input.organizationId },
      select: { id: true },
    });
    if (!courseOffering) {
      throw ApiError.notFound("Course offering not found");
    }
  }
}

function validateQuestion(input: {
  type: FeedbackQuestionType;
  options?: string[];
  maxRating?: number;
}) {
  if (
    (input.type === FeedbackQuestionType.SINGLE_CHOICE ||
      input.type === FeedbackQuestionType.MULTI_CHOICE) &&
    (!input.options || input.options.length < 2)
  ) {
    throw ApiError.badRequest("Choice questions require at least two options");
  }

  if (input.type === FeedbackQuestionType.RATING) {
    const maxRating = input.maxRating ?? 5;
    if (maxRating < 2 || maxRating > 10) {
      throw ApiError.badRequest("Rating maxRating must be between 2 and 10");
    }
  }
}

export async function createFeedbackForm(input: {
  organizationId: string;
  actor: Actor;
  title: string;
  description?: string;
  audience?: FeedbackAudience;
  targetId?: string;
  courseOfferingId?: string;
  isAnonymous?: boolean;
  opensAt?: Date;
  closesAt?: Date;
  status?: FeedbackFormStatus;
  questions: Array<{
    prompt: string;
    type: FeedbackQuestionType;
    options?: string[];
    required?: boolean;
    maxRating?: number;
    position?: number;
  }>;
}) {
  const audience = input.audience ?? FeedbackAudience.ALL;

  await assertCanManageFeedback(input);
  await assertValidFeedbackTarget({
    organizationId: input.organizationId,
    audience,
    targetId: input.targetId,
    courseOfferingId: input.courseOfferingId,
  });

  for (const question of input.questions) {
    validateQuestion(question);
  }

  return prisma.feedbackForm.create({
    data: {
      organizationId: input.organizationId,
      createdById: input.actor.id,
      title: input.title,
      description: input.description,
      audience,
      targetId: input.targetId,
      courseOfferingId: input.courseOfferingId,
      isAnonymous: input.isAnonymous ?? false,
      opensAt: input.opensAt,
      closesAt: input.closesAt,
      status: input.status ?? FeedbackFormStatus.DRAFT,
      questions: {
        create: input.questions.map((question, index) => ({
          prompt: question.prompt,
          type: question.type,
          options: question.options ?? [],
          required: question.required ?? true,
          maxRating:
            question.type === FeedbackQuestionType.RATING ? question.maxRating ?? 5 : question.maxRating,
          position: question.position ?? index,
        })),
      },
    },
    include: { questions: { orderBy: { position: "asc" } } },
  });
}

export async function listFeedbackForms(input: {
  organizationId: string;
  actor: Actor;
  status?: FeedbackFormStatus;
  courseOfferingId?: string;
}) {
  if (isOrgManager(input.actor)) {
    return prisma.feedbackForm.findMany({
      where: {
        organizationId: input.organizationId,
        status: input.status,
        courseOfferingId: input.courseOfferingId,
      },
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, name: true, role: true } },
        courseOffering: { select: { id: true, title: true } },
        _count: { select: { questions: true, responses: true } },
      },
    });
  }

  const user = await getActorAcademicContext(input.organizationId, input.actor);
  const audienceFilters = audienceWhereForUser(user);

  return prisma.feedbackForm.findMany({
    where: {
      organizationId: input.organizationId,
      courseOfferingId: input.courseOfferingId,
      ...activeWindowWhere(),
      OR: audienceFilters,
      ...(input.actor.role === UserRole.FACULTY && {
        OR: [
          ...audienceFilters,
          { createdById: input.actor.id },
          { courseOffering: { teachingAssignments: { some: { facultyId: input.actor.id } } } },
        ],
      }),
    },
    orderBy: { createdAt: "desc" },
    include: {
      createdBy: { select: { id: true, name: true, role: true } },
      courseOffering: { select: { id: true, title: true } },
      _count: { select: { questions: true, responses: true } },
    },
  });
}

async function getFeedbackFormForUser(input: {
  organizationId: string;
  actor: Actor;
  formId: string;
  requireManage?: boolean;
}) {
  const form = await prisma.feedbackForm.findFirst({
    where: { id: input.formId, organizationId: input.organizationId },
    include: {
      questions: { orderBy: { position: "asc" } },
      courseOffering: {
        select: {
          id: true,
          teachingAssignments: {
            where: { facultyId: input.actor.id },
            select: { id: true },
          },
          enrollments: {
            where: { studentId: input.actor.id },
            select: { id: true },
          },
        },
      },
    },
  });

  if (!form) {
    throw ApiError.notFound("Feedback form not found");
  }

  if (isOrgManager(input.actor)) {
    return form;
  }

  const assignedFaculty =
    input.actor.role === UserRole.FACULTY &&
    (form.createdById === input.actor.id || (form.courseOffering?.teachingAssignments.length ?? 0) > 0);

  if (input.requireManage) {
    if (assignedFaculty) {
      return form;
    }
    throw ApiError.forbidden();
  }

  if (assignedFaculty) {
    return form;
  }

  const visibleForms = await listFeedbackForms({
    organizationId: input.organizationId,
    actor: input.actor,
  });
  if (visibleForms.some((visibleForm) => visibleForm.id === input.formId)) {
    return form;
  }

  throw ApiError.forbidden();
}

export function getFeedbackForm(input: {
  organizationId: string;
  actor: Actor;
  formId: string;
}) {
  return getFeedbackFormForUser(input);
}

export async function updateFeedbackForm(input: {
  organizationId: string;
  actor: Actor;
  formId: string;
  title?: string;
  description?: string;
  status?: FeedbackFormStatus;
  opensAt?: Date | null;
  closesAt?: Date | null;
  isAnonymous?: boolean;
}) {
  await getFeedbackFormForUser({ ...input, requireManage: true });
  const { organizationId: _organizationId, actor: _actor, formId, ...updates } = input;

  return prisma.feedbackForm.update({
    where: { id: formId },
    data: updates,
    include: { questions: { orderBy: { position: "asc" } } },
  });
}

function assertAnswerValid(question: {
  id: string;
  type: FeedbackQuestionType;
  options: string[];
  required: boolean;
  maxRating: number | null;
}, answer?: FeedbackAnswerInput) {
  if (!answer) {
    if (question.required) {
      throw ApiError.badRequest(`Answer is required for question ${question.id}`);
    }
    return;
  }

  if (question.type === FeedbackQuestionType.RATING) {
    if (!answer.rating || answer.rating < 1 || answer.rating > (question.maxRating ?? 5)) {
      throw ApiError.badRequest(`Invalid rating for question ${question.id}`);
    }
  }

  if (question.type === FeedbackQuestionType.TEXT && !answer.textValue) {
    throw ApiError.badRequest(`Text answer is required for question ${question.id}`);
  }

  if (question.type === FeedbackQuestionType.YES_NO) {
    const value = answer.values?.[0];
    if (value !== "YES" && value !== "NO") {
      throw ApiError.badRequest(`YES_NO answer must be YES or NO for question ${question.id}`);
    }
  }

  if (question.type === FeedbackQuestionType.SINGLE_CHOICE) {
    const value = answer.values?.[0];
    if (!value || !question.options.includes(value)) {
      throw ApiError.badRequest(`Invalid choice for question ${question.id}`);
    }
  }

  if (question.type === FeedbackQuestionType.MULTI_CHOICE) {
    const values = answer.values ?? [];
    if (values.length === 0 || values.some((value) => !question.options.includes(value))) {
      throw ApiError.badRequest(`Invalid choices for question ${question.id}`);
    }
  }
}

export async function submitFeedbackResponse(input: {
  organizationId: string;
  actor: Actor;
  formId: string;
  answers: FeedbackAnswerInput[];
}) {
  const form = await getFeedbackFormForUser(input);
  const now = new Date();

  if (form.status !== FeedbackFormStatus.PUBLISHED) {
    throw ApiError.badRequest("Feedback form is not published");
  }
  if (form.opensAt && form.opensAt > now) {
    throw ApiError.badRequest("Feedback form is not open yet");
  }
  if (form.closesAt && form.closesAt < now) {
    throw ApiError.badRequest("Feedback form is closed");
  }

  if (!form.isAnonymous) {
    const existing = await prisma.feedbackResponse.findFirst({
      where: { formId: input.formId, respondentId: input.actor.id },
      select: { id: true },
    });

    if (existing) {
      throw ApiError.conflict("Feedback response already submitted");
    }
  }

  const answerMap = new Map(input.answers.map((answer) => [answer.questionId, answer]));
  for (const question of form.questions) {
    assertAnswerValid(question, answerMap.get(question.id));
  }

  return prisma.feedbackResponse.create({
    data: {
      organizationId: input.organizationId,
      formId: input.formId,
      respondentId: form.isAnonymous ? undefined : input.actor.id,
      answers: {
        create: form.questions
          .map((question) => {
            const answer = answerMap.get(question.id);
            if (!answer) {
              return null;
            }
            return {
              questionId: question.id,
              textValue: answer.textValue,
              values: answer.values ?? [],
              rating: answer.rating,
            };
          })
          .filter(Boolean) as Array<{
          questionId: string;
          textValue?: string;
          values: string[];
          rating?: number;
        }>,
      },
    },
    include: { answers: true },
  });
}

export async function listFeedbackResponses(input: {
  organizationId: string;
  actor: Actor;
  formId: string;
}) {
  await getFeedbackFormForUser({ ...input, requireManage: true });

  return prisma.feedbackResponse.findMany({
    where: { organizationId: input.organizationId, formId: input.formId },
    orderBy: { submittedAt: "desc" },
    include: {
      respondent: { select: { id: true, name: true, email: true, role: true } },
      answers: {
        include: { question: true },
        orderBy: { question: { position: "asc" } },
      },
    },
  });
}
