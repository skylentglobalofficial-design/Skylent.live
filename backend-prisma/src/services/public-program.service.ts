import { randomUUID } from "node:crypto";
import { Prisma, PublicProgramEnrollmentStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";
import {
  createPresignedDownloadUrl,
  createPresignedUploadUrl,
  getStoredAssetObject,
  isStoredAsset,
} from "../lib/storage.js";
import jwt from "jsonwebtoken";
import { jwtSecret, publicApiOrigin } from "../config/env.js";
import { createMuxPlaybackReference, isMuxVideo } from "../lib/mux.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

function uniqueUuids(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  for (const value of values) {
    const id = String(value || "").trim();
    if (isUuid(id)) seen.add(id);
  }
  return [...seen];
}

export type CurriculumLesson = {
  title: string;
  description?: string;
  videoUrl?: string;
  resourceUrl?: string;
  duration?: string;
  /** Extra resource links (docs, repos, etc.) */
  links?: { label?: string; url: string }[];
};

export type CurriculumQuestion = {
  prompt: string;
  options?: string[];
  correctAnswer?: string;
};

export type CurriculumModule = {
  id: string;
  title: string;
  lessons: CurriculumLesson[];
  kind?: "module" | "assignment" | "quiz" | "lab";
  locked?: boolean;
  /** Assignment / quiz body */
  description?: string;
  instructions?: string;
  resourceUrl?: string;
  videoUrl?: string;
  duration?: string;
  dueDate?: string;
  timeLimit?: number;
  passingScore?: number;
  maxAttempts?: number;
  maxMarks?: number;
  links?: { label?: string; url: string }[];
  /** Quiz questions */
  questions?: CurriculumQuestion[];
  labId?: string;
  labLanguage?: "PYTHON" | "SQL";
  starterCode?: string;
  datasetDefinition?: unknown;
  visibleChecks?: unknown;
  difficulty?: string;
  required?: boolean;
  points?: number;
};

export type CertificateInfo = {
  title?: string;
  description?: string;
  highlights?: string[];
  brochureUrl?: string | null;
  templateUrl?: string | null;
};

export type PricingPlanInfo = {
  planName: string;
  price: number;
  originalPrice?: number | null;
  features?: string[];
  isPopular?: boolean;
  /** When true, this plan is the one shown on the public catalogue card. */
  showOnCatalog?: boolean;
  /** When omitted, the plan includes every current curriculum item. */
  includedItemIds?: string[];
};

type ProgramInput = {
  slug: string;
  title: string;
  shortDesc?: string | null;
  description?: string | null;
  icon?: string;
  duration?: string | null;
  projects?: string | null;
  skills?: string[];
  status?: string;
  category?: string;
  thumbnailUrl?: string | null;
  startingPrice?: number | null;
  sortOrder?: number;
  curriculum?: CurriculumModule[] | null;
  certificate?: CertificateInfo | null;
  pricingPlans?: PricingPlanInfo[] | null;
  highlights?: string[];
};

const selectProgram = {
  id: true,
  slug: true,
  title: true,
  shortDesc: true,
  description: true,
  icon: true,
  duration: true,
  projects: true,
  skills: true,
  status: true,
  category: true,
  thumbnailUrl: true,
  startingPrice: true,
  sortOrder: true,
  curriculum: true,
  certificate: true,
  pricingPlans: true,
  highlights: true,
  previewVideoUrl: true,
  previewLessonTitle: true,
  createdAt: true,
  updatedAt: true,
  modules: {
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      title: true,
      type: true,
      description: true,
      instructions: true,
      resourceUrl: true,
      videoUrl: true,
      duration: true,
      dueDate: true,
      timeLimit: true,
      passingScore: true,
      maxAttempts: true,
      maxMarks: true,
      links: true,
      questions: true,
      labId: true,
      labLanguage: true,
      starterCode: true,
      datasetDefinition: true,
      visibleChecks: true,
      difficulty: true,
      required: true,
      points: true,
      sortOrder: true,
      lessons: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          title: true,
          description: true,
          videoUrl: true,
          resourceUrl: true,
          duration: true,
          links: true,
          sortOrder: true,
        },
      },
    },
  },
} as const;

type SelectedProgram = Prisma.PublicProgramGetPayload<{
  select: typeof selectProgram;
}>;

function cleanUploadUrl(value: unknown) {
  const urlValue = String(value || "").trim();
  if (!urlValue) return undefined;

  try {
    const parsed = new URL(urlValue, "http://localhost");
    const localHost = ["localhost", "127.0.0.1", "0.0.0.0"].includes(
      parsed.hostname
    );
    return localHost && parsed.pathname.startsWith("/uploads/")
      ? undefined
      : urlValue;
  } catch {
    return urlValue;
  }
}

function cleanLesson(raw: unknown): CurriculumLesson | null {
  if (raw == null) return null;
  // Legacy curriculum stored plain strings as lesson titles
  if (typeof raw === "string") {
    const title = raw.trim();
    return title ? { title } : null;
  }
  if (typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const title = String(row.title || "").trim();
  if (!title) return null;

  const linksRaw = Array.isArray(row.links) ? row.links : [];
  const links = linksRaw
    .map((link) => {
      if (!link || typeof link !== "object") {
        if (typeof link === "string" && link.trim()) {
          return { url: link.trim() };
        }
        return null;
      }
      const lr = link as Record<string, unknown>;
      const url = String(lr.url || "").trim();
      if (!url) return null;
      const label = lr.label != null ? String(lr.label).trim() : undefined;
      return { label: label || undefined, url };
    })
    .filter(Boolean) as { label?: string; url: string }[];

  const videoUrl =
    row.videoUrl != null && String(row.videoUrl).trim()
      ? String(row.videoUrl).trim()
      : undefined;
  const resourceUrl = cleanUploadUrl(row.resourceUrl);
  const description =
    row.description != null && String(row.description).trim()
      ? String(row.description).trim()
      : undefined;
  const duration =
    row.duration != null && String(row.duration).trim()
      ? String(row.duration).trim()
      : undefined;

  return {
    title,
    description,
    videoUrl,
    resourceUrl,
    duration,
    links: links.length ? links : undefined,
  };
}

function cleanQuestions(raw: unknown): CurriculumQuestion[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const questions = raw
    .map((q) => {
      if (typeof q === "string") {
        const prompt = q.trim();
        return prompt ? { prompt } : null;
      }
      if (!q || typeof q !== "object") return null;
      const row = q as Record<string, unknown>;
      const prompt = String(row.prompt || row.question || "").trim();
      if (!prompt) return null;
      const options = Array.isArray(row.options)
        ? row.options.map((o) => String(o || "").trim()).filter(Boolean)
        : undefined;
      const correctAnswer =
        row.correctAnswer != null && String(row.correctAnswer).trim()
          ? String(row.correctAnswer).trim()
          : undefined;
      return {
        prompt,
        options: options?.length ? options : undefined,
        correctAnswer,
      };
    })
    .filter(Boolean) as CurriculumQuestion[];
  return questions.length ? questions : undefined;
}

function roundedNumber(raw: unknown): number | undefined {
  if (raw == null || String(raw).trim() === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? Math.round(value) : undefined;
}

function cleanCurriculum(raw: unknown): CurriculumModule[] | null {
  if (raw == null) return null;
  if (!Array.isArray(raw)) return null;
  const usedIds = new Set<string>();
  const modules = raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const title = String(row.title || "").trim();
      if (!title) return null;
      let id = isUuid(row.id) ? String(row.id).trim() : randomUUID();
      if (usedIds.has(id)) id = randomUUID();
      usedIds.add(id);
      const lessons = Array.isArray(row.lessons)
        ? (row.lessons.map(cleanLesson).filter(Boolean) as CurriculumLesson[])
        : [];
      const kindRaw = String(row.kind || "module").toLowerCase();
      const kind =
        kindRaw === "assignment" || kindRaw === "quiz" || kindRaw === "lab" || kindRaw === "module"
          ? (kindRaw as CurriculumModule["kind"])
          : "module";

      const linksRaw = Array.isArray(row.links) ? row.links : [];
      const links = linksRaw
        .map((link) => {
          if (!link || typeof link !== "object") {
            if (typeof link === "string" && link.trim()) {
              return { url: link.trim() };
            }
            return null;
          }
          const lr = link as Record<string, unknown>;
          const url = String(lr.url || "").trim();
          if (!url) return null;
          const label =
            lr.label != null ? String(lr.label).trim() : undefined;
          return { label: label || undefined, url };
        })
        .filter(Boolean) as { label?: string; url: string }[];

      const maxMarks = roundedNumber(row.maxMarks);
      const timeLimit = roundedNumber(row.timeLimit);
      const passingScore = roundedNumber(row.passingScore);
      const maxAttempts = roundedNumber(row.maxAttempts);
      const dueDate =
        row.dueDate != null && String(row.dueDate).trim()
          ? String(row.dueDate).trim()
          : undefined;

      return {
        id,
        title,
        lessons,
        kind,
        description:
          row.description != null && String(row.description).trim()
            ? String(row.description).trim()
            : undefined,
        instructions:
          row.instructions != null && String(row.instructions).trim()
            ? String(row.instructions).trim()
            : undefined,
        resourceUrl: cleanUploadUrl(row.resourceUrl),
        videoUrl:
          row.videoUrl != null && String(row.videoUrl).trim()
            ? String(row.videoUrl).trim()
            : undefined,
        duration:
          row.duration != null && String(row.duration).trim()
            ? String(row.duration).trim()
            : undefined,
        dueDate,
        timeLimit,
        passingScore,
        maxAttempts,
        maxMarks,
        links: links.length ? links : undefined,
        questions: cleanQuestions(row.questions),
        labId: isUuid(row.labId) ? String(row.labId) : undefined,
        labLanguage: row.labLanguage === "PYTHON" || row.labLanguage === "SQL" ? row.labLanguage : undefined,
        starterCode: row.starterCode != null ? String(row.starterCode).slice(0, 100_000) : undefined,
        datasetDefinition: row.datasetDefinition,
        visibleChecks: row.visibleChecks,
        difficulty: row.difficulty != null ? String(row.difficulty).slice(0, 40) : undefined,
        required: typeof row.required === "boolean" ? row.required : undefined,
        points: roundedNumber(row.points),
      };
    })
    .filter(Boolean) as CurriculumModule[];
  return modules;
}

function curriculumFromModules(
  modules: SelectedProgram["modules"]
): CurriculumModule[] {
  const raw = modules.map((module) => ({
    id: module.id,
    title: module.title,
    kind: module.type,
    description: module.description,
    instructions: module.instructions,
    resourceUrl: module.resourceUrl,
    videoUrl: module.videoUrl,
    duration: module.duration,
    dueDate: module.dueDate,
    timeLimit: module.timeLimit,
    passingScore: module.passingScore,
    maxAttempts: module.maxAttempts,
    maxMarks: module.maxMarks,
    links: module.links,
    questions: module.questions,
    labId: module.labId,
    labLanguage: module.labLanguage,
    starterCode: module.starterCode,
    datasetDefinition: module.datasetDefinition,
    visibleChecks: module.visibleChecks,
    difficulty: module.difficulty,
    required: module.required,
    points: module.points,
    lessons: module.lessons.map((lesson) => ({
      title: lesson.title,
      description: lesson.description,
      videoUrl: lesson.videoUrl,
      resourceUrl: lesson.resourceUrl,
      duration: lesson.duration,
      links: lesson.links,
    })),
  }));

  return cleanCurriculum(raw) ?? [];
}

function effectiveCurriculum(
  program: Pick<SelectedProgram, "modules" | "curriculum">
): CurriculumModule[] | null {
  // A relational curriculum is authoritative even when it only contains
  // internal assignment/quiz items. An empty relation therefore must not
  // silently fall back to stale legacy JSON.
  if (program.modules.length > 0) {
    return curriculumFromModules(program.modules);
  }
  return cleanCurriculum(program.curriculum);
}

function serializeProgram(program: SelectedProgram, publicOnly: boolean, revealAnswers = false) {
  const {
    modules,
    certificate,
    curriculum: legacyCurriculum,
    pricingPlans,
    ...base
  } = program;
  const curriculum = effectiveCurriculum({
    modules,
    curriculum: legacyCurriculum,
  });
  const publicCurriculum = curriculum
    ? curriculum.map((item) => ({
        ...item,
        videoUrl:
          isStoredAsset(item.videoUrl) || isMuxVideo(item.videoUrl)
            ? undefined
            : item.videoUrl,
        resourceUrl: isStoredAsset(item.resourceUrl)
          ? undefined
          : item.resourceUrl,
        questions: item.questions?.map((question) => ({
          prompt: question.prompt,
          options: question.options,
          ...(!publicOnly && revealAnswers ? { correctAnswer: question.correctAnswer } : {}),
        })),
        lessons: (item.lessons || []).map((lesson) => ({
          ...lesson,
          videoUrl:
            isStoredAsset(lesson.videoUrl) || isMuxVideo(lesson.videoUrl)
              ? undefined
              : lesson.videoUrl,
          resourceUrl: isStoredAsset(lesson.resourceUrl)
            ? undefined
            : lesson.resourceUrl,
        })),
      }))
    : curriculum;

  return {
    ...base,
    pricingPlans: cleanPricingPlans(pricingPlans),
    previewVideoUrl: publicOnly ? undefined : base.previewVideoUrl,
    certificate: cleanCertificate(certificate),
    curriculum: publicOnly ? publicCurriculum : curriculum,
  };
}

function snapshotIdsForPlan(
  plan: PricingPlanInfo | undefined,
  allIds: string[]
): string[] {
  if (!plan || plan.includedItemIds === undefined) return [...allIds];
  return plan.includedItemIds.filter((id) => allIds.includes(id));
}

function currentPlanItemIds(
  plan: PricingPlanInfo | undefined,
  allIds: string[]
): string[] {
  if (!plan) return [];
  if (plan.includedItemIds === undefined) return [...allIds];
  return plan.includedItemIds.filter((id) => allIds.includes(id));
}

/** `null` means full curriculum access. */
function resolveEnrollmentAccess(
  enrollment: {
    planName: string | null;
    includedItemIds: string[];
    entitlementsFrozen?: boolean;
  },
  program: SelectedProgram
): string[] | null {
  const curriculum = effectiveCurriculum(program) ?? [];
  const allIds = curriculum.map((item) => item.id);
  const plans = cleanPricingPlans(program.pricingPlans) ?? [];
  const currentPlan = enrollment.planName
    ? plans.find((plan) => plan.planName === enrollment.planName)
    : undefined;
  const snapshot = (enrollment.includedItemIds ?? []).filter((id) =>
    allIds.includes(id)
  );
  const planUnrestricted =
    Boolean(currentPlan) && currentPlan!.includedItemIds === undefined;

  // Purchases made before plan entitlements keep full access.
  if (!enrollment.entitlementsFrozen) return null;
  if (planUnrestricted) return null;

  return [
    ...new Set([...snapshot, ...currentPlanItemIds(currentPlan, allIds)]),
  ];
}

function lockCurriculumItem(item: CurriculumModule): CurriculumModule {
  return {
    ...item,
    locked: true,
    videoUrl: undefined,
    resourceUrl: undefined,
    questions: item.questions?.map((question) => ({
      prompt: question.prompt,
      options: question.options,
    })),
    lessons: (item.lessons || []).map((lesson) => ({
      ...lesson,
      videoUrl: undefined,
      resourceUrl: undefined,
    })),
  };
}

function applyEnrollmentAccess(
  program: ReturnType<typeof serializeProgram>,
  includedItemIds: string[] | null
) {
  if (!program.curriculum) return program;
  if (includedItemIds === null) {
    return {
      ...program,
      curriculum: program.curriculum.map((item) => ({
        ...item,
        locked: false,
      })),
    };
  }
  const allowed = new Set(includedItemIds);
  return {
    ...program,
    curriculum: program.curriculum.map((item) =>
      allowed.has(item.id) ? { ...item, locked: false } : lockCurriculumItem(item)
    ),
  };
}

function collectMediaValues(item: CurriculumModule): string[] {
  const values = [item.videoUrl, item.resourceUrl];
  for (const lesson of item.lessons || []) {
    values.push(lesson.videoUrl, lesson.resourceUrl);
  }
  return values.filter((value): value is string => Boolean(value));
}

function mediaContainsKey(value: string, key: string): boolean {
  const normalizedKey = key.replace(/^r2:\/\//, "");
  if (value === key || value === `r2://${normalizedKey}`) return true;
  if (value.includes(normalizedKey)) return true;
  try {
    const url = new URL(value, "http://localhost");
    const queryKey = url.searchParams.get("key");
    if (queryKey && (queryKey === normalizedKey || queryKey === key)) {
      return true;
    }
  } catch {
    // ignore invalid URLs
  }
  return false;
}

async function loadPaidEnrollment(userId: string, slug: string) {
  const program = await prisma.publicProgram.findFirst({
    where: { slug, status: "published" },
    select: selectProgram,
  });
  if (!program) throw ApiError.notFound("Program not found");

  const enrollment = await prisma.publicProgramEnrollment.findUnique({
    where: { programId_userId: { programId: program.id, userId } },
  });
  if (!enrollment || enrollment.status !== PublicProgramEnrollmentStatus.PAID) {
    throw ApiError.forbidden(
      "Purchase this program to access the learning content"
    );
  }
  return { program, enrollment };
}

export function createProgramAssetToken(userId: string, slug: string) {
  return jwt.sign(
    { sub: userId, slug, purpose: "program_asset" },
    jwtSecret,
    { expiresIn: "2h" }
  );
}

function programAssetStreamUrl(slug: string, storageKey: string, token?: string) {
  const path = `/api/programs/${encodeURIComponent(slug)}/assets/stream?key=${encodeURIComponent(storageKey)}`;
  const origin = publicApiOrigin();
  const url = origin ? `${origin}${path}` : path;
  return token ? `${url}&token=${encodeURIComponent(token)}` : url;
}

async function signProgramAssets(
  program: ReturnType<typeof serializeProgram>,
  playbackToken?: string
) {
  if (!Array.isArray(program.curriculum)) return program;

  const signVideoAsset = async (value?: string) => {
    if (!value) return value;
    if (isMuxVideo(value)) return createMuxPlaybackReference(value);
    if (isStoredAsset(value)) {
      return programAssetStreamUrl(program.slug, value, playbackToken);
    }
    return value;
  };
  const signResourceAsset = async (value?: string) =>
    value && isStoredAsset(value)
      ? programAssetStreamUrl(program.slug, value, playbackToken)
      : value;

  const curriculum = await Promise.all(
    program.curriculum.map(async (module) => {
      if (module.locked) return module;
      return {
        ...module,
        videoUrl: await signVideoAsset(module.videoUrl),
        resourceUrl: await signResourceAsset(module.resourceUrl),
        lessons: await Promise.all(
          (module.lessons || []).map(async (lesson) => ({
            ...lesson,
            videoUrl: await signVideoAsset(lesson.videoUrl),
            resourceUrl: await signResourceAsset(lesson.resourceUrl),
          }))
        ),
      };
    })
  );

  return { ...program, curriculum };
}

export async function streamMyProgramAsset(input: {
  userId: string;
  slug: string;
  key: string;
  range?: string;
}) {
  const { program, enrollment } = await loadPaidEnrollment(
    input.userId,
    input.slug
  );

  const key = input.key.replace(/^r2:\/\//, "");
  if (!key.startsWith(`program-assets/${program.id}/`)) {
    throw ApiError.forbidden("Asset does not belong to this program");
  }

  const ownSubmission = await prisma.publicProgramAssignmentSubmission.findFirst({
    where: { programId: program.id, userId: input.userId, fileUrl: `r2://${key}` },
    select: { id: true },
  });
  if (ownSubmission) {
    return getStoredAssetObject({ key, range: input.range });
  }

  const includedItemIds = resolveEnrollmentAccess(enrollment, program);
  if (includedItemIds !== null) {
    const allowedItems = (effectiveCurriculum(program) ?? []).filter((item) =>
      includedItemIds.includes(item.id)
    );
    const allowed = allowedItems.some((item) =>
      collectMediaValues(item).some((value) => mediaContainsKey(value, key))
    );
    if (!allowed) {
      throw ApiError.forbidden("This file is not included in your learning plan");
    }
  }

  return getStoredAssetObject({ key, range: input.range });
}

export async function assertMyPaidProgramAccess(userId: string, slug: string) {
  const program = await prisma.publicProgram.findFirst({
    where: { slug, status: "published" },
    select: { id: true },
  });
  if (!program) throw ApiError.notFound("Program not found");

  const enrollment = await prisma.publicProgramEnrollment.findUnique({
    where: { programId_userId: { programId: program.id, userId } },
    select: { status: true },
  });
  if (!enrollment || enrollment.status !== PublicProgramEnrollmentStatus.PAID) {
    throw ApiError.forbidden("Purchase this program to access the learning content");
  }
  return program;
}

async function getAssignmentModuleForProgram(input: {
  programId: string;
  moduleId: string;
}) {
  const module = await prisma.publicProgramModule.findFirst({
    where: {
      id: input.moduleId,
      publicProgramId: input.programId,
      type: "assignment",
    },
    select: {
      id: true,
      publicProgramId: true,
      title: true,
      description: true,
      instructions: true,
      resourceUrl: true,
      dueDate: true,
      maxMarks: true,
    },
  });
  if (!module) throw ApiError.notFound("Assignment not found in this program");
  return module;
}

function assignmentSubmissionKey(programId: string, moduleId: string, userId: string, filename: string) {
  const safeFilename = filename
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-120);
  return `program-assets/${programId}/assignments/${moduleId}/submissions/${userId}/${randomUUID()}-${safeFilename || "submission"}`;
}

async function getPaidProgramForUser(userId: string, slug: string) {
  const { program, enrollment } = await loadPaidEnrollment(userId, slug);
  return { program, enrollment };
}

function assertAssignmentIncluded(
  program: SelectedProgram,
  enrollment: { planName: string | null; includedItemIds: string[]; entitlementsFrozen?: boolean },
  moduleId: string
) {
  const included = resolveEnrollmentAccess(enrollment, program);
  if (included !== null && !included.includes(moduleId)) {
    throw ApiError.forbidden("This assignment is not included in your learning plan");
  }
}

export async function createStudentAssignmentUpload(input: {
  userId: string;
  slug: string;
  moduleId: string;
  filename: string;
  contentType: string;
}) {
  const { program, enrollment } = await getPaidProgramForUser(input.userId, input.slug);
  await getAssignmentModuleForProgram({ programId: program.id, moduleId: input.moduleId });
  assertAssignmentIncluded(program, enrollment, input.moduleId);
  const key = assignmentSubmissionKey(
    program.id,
    input.moduleId,
    input.userId,
    input.filename
  );
  const upload = await createPresignedUploadUrl({ key, contentType: input.contentType });
  return { ...upload, storageKey: `r2://${upload.key}` };
}

export async function submitStudentAssignment(input: {
  userId: string;
  slug: string;
  moduleId: string;
  fileUrl: string;
  note?: string;
}) {
  const { program, enrollment } = await getPaidProgramForUser(input.userId, input.slug);
  const module = await getAssignmentModuleForProgram({
    programId: program.id,
    moduleId: input.moduleId,
  });
  assertAssignmentIncluded(program, enrollment, input.moduleId);
  const key = input.fileUrl.replace(/^r2:\/\//, "");
  const expectedPrefix = `program-assets/${program.id}/assignments/${module.id}/submissions/${input.userId}/`;
  if (!isStoredAsset(input.fileUrl) || !key.startsWith(expectedPrefix)) {
    throw ApiError.badRequest("The uploaded file does not belong to this assignment");
  }
  if (module.dueDate && new Date(module.dueDate).getTime() < Date.now()) {
    throw ApiError.badRequest("The assignment due date has passed");
  }

  const submission = await prisma.publicProgramAssignmentSubmission.upsert({
    where: { moduleId_userId: { moduleId: module.id, userId: input.userId } },
    create: {
      programId: program.id,
      moduleId: module.id,
      userId: input.userId,
      fileUrl: input.fileUrl,
      note: input.note?.trim() || null,
    },
    update: {
      fileUrl: input.fileUrl,
      note: input.note?.trim() || null,
      submittedAt: new Date(),
    },
    select: {
      id: true,
      fileUrl: true,
      note: true,
      submittedAt: true,
      updatedAt: true,
    },
  });
  return {
    ...submission,
    fileUrl: programAssetStreamUrl(
      input.slug,
      submission.fileUrl,
      createProgramAssetToken(input.userId, input.slug)
    ),
  };
}

export async function listMyProgramAssignments(userId: string, slug: string) {
  const { program, enrollment } = await getPaidProgramForUser(userId, slug);
  const included = resolveEnrollmentAccess(enrollment, program);
  const token = createProgramAssetToken(userId, slug);
  const modules = await prisma.publicProgramModule.findMany({
    where: {
      publicProgramId: program.id,
      type: "assignment",
      ...(included !== null ? { id: { in: included } } : {}),
    },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      title: true,
      description: true,
      instructions: true,
      resourceUrl: true,
      dueDate: true,
      maxMarks: true,
      assignmentSubmissions: {
        where: { userId },
        take: 1,
        select: {
          id: true,
          fileUrl: true,
          note: true,
          submittedAt: true,
          updatedAt: true,
        },
      },
    },
  });
  return modules.map((module) => ({
    ...module,
    resourceUrl: module.resourceUrl && isStoredAsset(module.resourceUrl)
      ? programAssetStreamUrl(slug, module.resourceUrl, token)
      : module.resourceUrl,
    submissions: module.assignmentSubmissions.map((submission) => ({
      ...submission,
      fileUrl: programAssetStreamUrl(slug, submission.fileUrl, token),
    })),
  }));
}

export async function listAdminProgramAssignmentSubmissions(input: {
  programId: string;
  moduleId: string;
}) {
  await getAssignmentModuleForProgram({
    programId: input.programId,
    moduleId: input.moduleId,
  });
  return prisma.publicProgramAssignmentSubmission.findMany({
    where: { programId: input.programId, moduleId: input.moduleId },
    orderBy: { submittedAt: "desc" },
    select: {
      id: true,
      fileUrl: true,
      note: true,
      submittedAt: true,
      updatedAt: true,
      user: { select: { id: true, name: true, email: true, enrollmentNo: true } },
    },
  });
}

export async function createAdminAssignmentDownloadUrl(input: {
  programId: string;
  moduleId: string;
  submissionId: string;
}) {
  const row = await prisma.publicProgramAssignmentSubmission.findFirst({
    where: {
      id: input.submissionId,
      programId: input.programId,
      moduleId: input.moduleId,
    },
    select: { fileUrl: true },
  });
  if (!row || !isStoredAsset(row.fileUrl)) {
    throw ApiError.notFound("Assignment submission not found");
  }
  return createPresignedDownloadUrl({
    key: row.fileUrl,
    expiresInSeconds: 300,
  });
}

export async function gradeProgramQuiz(input: {
  userId: string;
  slug: string;
  moduleId: string;
  answers: string[];
}) {
  const { program, enrollment } = await getPaidProgramForUser(input.userId, input.slug);
  assertAssignmentIncluded(program, enrollment, input.moduleId);
  const module = program.modules.find(
    (candidate) => candidate.id === input.moduleId && candidate.type === "quiz"
  );
  if (!module) throw ApiError.notFound("Quiz not found in this program");
  const questions = cleanQuestions(module.questions) ?? [];
  if (!questions.length) throw ApiError.badRequest("This quiz has no questions yet");

  const correct = questions.reduce(
    (count, question, index) => count + (input.answers[index] === question.correctAnswer ? 1 : 0),
    0
  );
  const score = Math.round((correct / questions.length) * 100);
  const passingScore = module.passingScore ?? 60;
  return {
    score,
    correct,
    total: questions.length,
    passingScore,
    passed: score >= passingScore,
  };
}

/** At least one curriculum module (kind module or unset) with a title. */
export function hasPublishableCurriculum(curriculum: unknown): boolean {
  const cleaned = cleanCurriculum(curriculum);
  if (!cleaned || cleaned.length === 0) return false;
  return cleaned.some(
    (m) => m.title && (m.kind === "module" || m.kind === undefined || !m.kind)
  );
}

export function hasValidPublishedQuizzes(curriculum: CurriculumModule[] | null): boolean {
  for (const item of curriculum ?? []) {
    if (item.kind !== "quiz") continue;
    const questions = item.questions ?? [];
    if (questions.length === 0) return false;
    if (
      questions.some((question) => {
        const options = question.options ?? [];
        return (
          !question.prompt.trim() ||
          options.length !== 4 ||
          !question.correctAnswer ||
          !options.includes(question.correctAnswer)
        );
      })
    ) {
      return false;
    }
  }
  return true;
}

/** At least one named pricing plan (Learning Plans on the public page). */
export function hasPublishablePricingPlans(plans: unknown): boolean {
  const cleaned = cleanPricingPlans(plans);
  return Boolean(cleaned && cleaned.length > 0);
}

/** Lowest plan price for program list/card “from” price. */
function startingPriceFromPlans(
  plans: PricingPlanInfo[] | null | undefined
): number | null {
  if (!plans || plans.length === 0) return null;
  const prices = plans.map((p) => p.price).filter((n) => Number.isFinite(n));
  if (prices.length === 0) return null;
  return Math.min(...prices);
}

function cleanCertificate(raw: unknown): CertificateInfo | null {
  if (raw == null) return null;
  if (typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const title = row.title != null ? String(row.title).trim() : undefined;
  const description =
    row.description != null ? String(row.description).trim() : undefined;
  const highlights = Array.isArray(row.highlights)
    ? row.highlights.map((h) => String(h || "").trim()).filter(Boolean)
    : undefined;
  const brochureUrl = cleanUploadUrl(row.brochureUrl) ?? null;
  const templateUrl = cleanUploadUrl(row.templateUrl) ?? null;
  if (
    !title &&
    !description &&
    (!highlights || highlights.length === 0) &&
    !brochureUrl &&
    !templateUrl
  ) {
    return null;
  }
  return { title, description, highlights, brochureUrl, templateUrl };
}

function cleanPricingPlans(raw: unknown): PricingPlanInfo[] | null {
  if (raw == null) return null;
  if (!Array.isArray(raw)) return null;
  const plans = raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const planName = String(row.planName || row.plan_name || "").trim();
      if (!planName) return null;
      const price = Number(row.price);
      if (!Number.isFinite(price) || price < 0) return null;
      const originalRaw = row.originalPrice ?? row.original_price;
      const originalPrice =
        originalRaw === null || originalRaw === undefined || originalRaw === ""
          ? null
          : Number(originalRaw);
      const features = Array.isArray(row.features)
        ? row.features.map((f) => String(f || "").trim()).filter(Boolean)
        : [];
      const isPopular = Boolean(row.isPopular ?? row.is_popular);
      const showOnCatalog = Boolean(
        row.showOnCatalog ?? row.show_on_catalog
      );
      const includedRaw = row.includedItemIds ?? row.included_item_ids;
      const includedItemIds = Array.isArray(includedRaw)
        ? uniqueUuids(includedRaw)
        : undefined;
      return {
        planName,
        price: Math.round(price),
        originalPrice:
          originalPrice != null && Number.isFinite(originalPrice)
            ? Math.round(originalPrice)
            : null,
        features,
        isPopular,
        showOnCatalog,
        ...(includedItemIds !== undefined ? { includedItemIds } : {}),
      };
    })
    .filter(Boolean) as PricingPlanInfo[];
  const catalogIndex = plans.findIndex((plan) => plan.showOnCatalog);
  return plans.map((plan, index) => ({
    ...plan,
    showOnCatalog: catalogIndex >= 0 && index === catalogIndex,
  }));
}

function sanitizePlanAccess(
  plans: PricingPlanInfo[] | null,
  curriculum: CurriculumModule[] | null
): PricingPlanInfo[] | null {
  if (!plans) return plans;
  const validIds = new Set((curriculum ?? []).map((item) => item.id));
  return plans.map((plan) => {
    if (plan.includedItemIds === undefined) return plan;
    return {
      ...plan,
      includedItemIds: plan.includedItemIds.filter((id) => validIds.has(id)),
    };
  });
}

function cleanProgramInput(input: ProgramInput) {
  const curriculum = cleanCurriculum(input.curriculum);
  const pricingPlans = sanitizePlanAccess(
    cleanPricingPlans(input.pricingPlans),
    curriculum
  );
  const fromPlans = startingPriceFromPlans(pricingPlans);
  return {
    slug: input.slug.trim(),
    title: input.title.trim(),
    shortDesc: input.shortDesc?.trim() || null,
    description: input.description?.trim() || null,
    icon: input.icon?.trim() || "BookOpen",
    duration: input.duration?.trim() || null,
    projects: input.projects?.trim() || null,
    skills: input.skills ?? [],
    status: input.status ?? "draft",
    category: input.category ?? "skill",
    thumbnailUrl: input.thumbnailUrl?.trim() || null,
    // Prefer lowest pricing-plan amount for catalogue “from” price
    startingPrice: fromPlans ?? input.startingPrice ?? null,
    sortOrder: input.sortOrder ?? 0,
    curriculum,
    certificate: cleanCertificate(input.certificate),
    pricingPlans,
    highlights: (input.highlights ?? []).map((h) => h.trim()).filter(Boolean),
  };
}

async function syncCurriculumRelations(
  tx: Prisma.TransactionClient,
  programId: string,
  curriculum: CurriculumModule[] | null,
  programStatus = "draft"
) {
  await tx.publicProgramModule.deleteMany({
    where: { publicProgramId: programId },
  });
  await tx.publicProgramLab.deleteMany({ where: { programId } });

  for (const [moduleIndex, module] of (curriculum ?? []).entries()) {
    let linkedLabId: string | undefined;
    if (module.kind === "lab") {
      if (!module.labLanguage || !module.starterCode?.trim() || !module.instructions?.trim()) {
        throw ApiError.badRequest(`Lab "${module.title}" needs a language, instructions, and starter code`);
      }
      const lab = module.labId
        ? await tx.virtualLab.upsert({
            where: { id: module.labId },
            update: {
              title: module.title,
              description: module.description,
              language: module.labLanguage,
              instructions: module.instructions,
              starterCode: module.starterCode,
              difficulty: module.difficulty || "beginner",
              datasetDefinition: module.datasetDefinition == null ? Prisma.DbNull : module.datasetDefinition as Prisma.InputJsonValue,
              visibleChecks: module.visibleChecks == null ? Prisma.DbNull : module.visibleChecks as Prisma.InputJsonValue,
              status: programStatus === "published" ? "PUBLISHED" : "DRAFT",
            },
            create: {
              id: module.labId,
              slug: `program-${programId.slice(0, 8)}-${module.id.slice(0, 8)}`,
              title: module.title,
              description: module.description,
              language: module.labLanguage,
              instructions: module.instructions,
              starterCode: module.starterCode,
              difficulty: module.difficulty || "beginner",
              datasetDefinition: module.datasetDefinition == null ? Prisma.DbNull : module.datasetDefinition as Prisma.InputJsonValue,
              visibleChecks: module.visibleChecks == null ? Prisma.DbNull : module.visibleChecks as Prisma.InputJsonValue,
              status: programStatus === "published" ? "PUBLISHED" : "DRAFT",
            },
            select: { id: true },
          })
        : await tx.virtualLab.create({
            data: {
              title: module.title,
              slug: `program-${programId.slice(0, 8)}-${module.id.slice(0, 8)}`,
              description: module.description,
              language: module.labLanguage,
              instructions: module.instructions,
              starterCode: module.starterCode,
              difficulty: module.difficulty || "beginner",
              datasetDefinition: module.datasetDefinition == null ? Prisma.DbNull : module.datasetDefinition as Prisma.InputJsonValue,
              visibleChecks: module.visibleChecks == null ? Prisma.DbNull : module.visibleChecks as Prisma.InputJsonValue,
              status: programStatus === "published" ? "PUBLISHED" : "DRAFT",
            },
            select: { id: true },
          });
      linkedLabId = lab.id;
    }
    await tx.publicProgramModule.create({
      data: {
        id: module.id,
        program: { connect: { id: programId } },
        title: module.title,
        type: module.kind ?? "module",
        description: module.description,
        instructions: module.instructions,
        resourceUrl: module.resourceUrl,
        videoUrl: module.videoUrl,
        duration: module.duration,
        dueDate: module.dueDate,
        timeLimit: module.timeLimit,
        passingScore: module.passingScore,
        maxAttempts: module.maxAttempts,
        maxMarks: module.maxMarks,
        links: module.links?.length
          ? (module.links as Prisma.InputJsonValue)
          : undefined,
        questions: module.questions?.length
          ? (module.questions as Prisma.InputJsonValue)
          : undefined,
        labId: linkedLabId,
        labLanguage: module.labLanguage,
        starterCode: module.starterCode,
        datasetDefinition: module.datasetDefinition == null ? undefined : module.datasetDefinition as Prisma.InputJsonValue,
        visibleChecks: module.visibleChecks == null ? undefined : module.visibleChecks as Prisma.InputJsonValue,
        difficulty: module.difficulty,
        required: module.required,
        points: module.points,
        sortOrder: moduleIndex,
        lessons: {
          create: module.lessons.map((lesson, lessonIndex) => ({
            title: lesson.title,
            description: lesson.description,
            videoUrl: lesson.videoUrl,
            resourceUrl: lesson.resourceUrl,
            duration: lesson.duration,
            links: lesson.links?.length
              ? (lesson.links as Prisma.InputJsonValue)
              : undefined,
            sortOrder: lessonIndex,
          })),
        },
      },
    });
    if (linkedLabId) {
      await tx.publicProgramLab.create({
        data: {
          programId,
          labId: linkedLabId,
          sortOrder: moduleIndex,
          required: Boolean(module.required),
          points: module.points ?? 100,
        },
      });
    }
  }
}

export async function listPublicPrograms() {
  const programs = await prisma.publicProgram.findMany({
    where: { status: "published" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: selectProgram,
  });
  return programs.map((program) => serializeProgram(program, true));
}

export async function listAdminPrograms() {
  const programs = await prisma.publicProgram.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: selectProgram,
  });
  return programs.map((program) => serializeProgram(program, false, true));
}

export async function getPublicProgramBySlug(slug: string) {
  const program = await prisma.publicProgram.findFirst({
    where: { slug, status: "published" },
    select: selectProgram,
  });
  if (!program) throw ApiError.notFound("Program not found");
  const result = serializeProgram(program, true);
  return {
    ...result,
    previewVideoUrl: program.previewVideoUrl && isMuxVideo(program.previewVideoUrl)
      ? createMuxPlaybackReference(program.previewVideoUrl)
      : undefined,
  };
}

export async function setProgramPreview(input: {
  programId: string;
  lessonTitle: string;
  previewVideoUrl: string;
}) {
  return prisma.publicProgram.update({
    where: { id: input.programId },
    data: {
      previewLessonTitle: input.lessonTitle.trim(),
      previewVideoUrl: input.previewVideoUrl,
    },
    select: selectProgram,
  });
}

export async function listMyPublicProgramEnrollments(userId: string) {
  const enrollments = await prisma.publicProgramEnrollment.findMany({
    where: {
      userId,
      status: PublicProgramEnrollmentStatus.PAID,
    },
    orderBy: { purchasedAt: "desc" },
    include: {
      program: { select: selectProgram },
    },
  });

  return Promise.all(enrollments.map(async ({ program, ...enrollment }) => ({
    ...enrollment,
    // Curriculum for the learner library, gated by the purchased plan
    program: await signProgramAssets(
      applyEnrollmentAccess(
        serializeProgram(program, false),
        resolveEnrollmentAccess(enrollment, program)
      ),
      createProgramAssetToken(userId, program.slug)
    ),
  })));
}

/**
 * Enrolled open-learner / student access to a purchased program for the
 * in-dashboard player (modules, lessons, videos, resources).
 */
export async function getMyEnrolledProgramForLearning(
  userId: string,
  slug: string
) {
  const program = await prisma.publicProgram.findFirst({
    where: { slug, status: "published" },
    select: selectProgram,
  });
  if (!program) throw ApiError.notFound("Program not found");

  const enrollment = await prisma.publicProgramEnrollment.findUnique({
    where: {
      programId_userId: {
        programId: program.id,
        userId,
      },
    },
  });

  if (!enrollment || enrollment.status !== PublicProgramEnrollmentStatus.PAID) {
    throw ApiError.forbidden(
      "Purchase this program to access the learning content in your dashboard"
    );
  }

  return {
    enrollment,
    program: await signProgramAssets(
      applyEnrollmentAccess(
        serializeProgram(program, false),
        resolveEnrollmentAccess(enrollment, program)
      ),
      createProgramAssetToken(userId, slug)
    ),
  };
}

export async function purchasePublicProgram(input: {
  slug: string;
  userId: string;
  planName?: string;
}) {
  const program = await prisma.publicProgram.findFirst({
    where: { slug: input.slug, status: "published" },
    select: selectProgram,
  });
  if (!program) throw ApiError.notFound("Program not found");

  const existing = await prisma.publicProgramEnrollment.findUnique({
    where: {
      programId_userId: {
        programId: program.id,
        userId: input.userId,
      },
    },
  });
  const plans = cleanPricingPlans(program.pricingPlans) ?? [];
  const requestedPlan = input.planName?.trim();
  const selectedPlan = requestedPlan
    ? plans.find((plan) => plan.planName === requestedPlan)
    : plans.find((plan) => plan.isPopular) ??
      [...plans].sort((a, b) => a.price - b.price)[0];

  if (requestedPlan && !selectedPlan) {
    throw ApiError.badRequest("The selected learning plan is no longer available");
  }

  const amountInr = selectedPlan?.price ?? program.startingPrice;
  if (amountInr == null || !Number.isFinite(amountInr) || amountInr < 0) {
    throw ApiError.badRequest("Pricing has not been configured for this program");
  }

  const curriculum = effectiveCurriculum(program) ?? [];
  const allIds = curriculum.map((item) => item.id);
  const snapshotIds = snapshotIdsForPlan(selectedPlan, allIds);
  const planName = selectedPlan?.planName ?? "Standard access";

  if (existing?.status === PublicProgramEnrollmentStatus.PAID) {
    if (existing.planName === planName) {
      return {
        enrollment: existing,
        program: serializeProgram(program, true),
        alreadyPurchased: true,
        upgraded: false,
      };
    }
    if (Math.round(amountInr) < existing.amountInr) {
      throw ApiError.badRequest(
        "You already have a higher-priced plan. Downgrades are not available."
      );
    }
    const mergedIds = [
      ...new Set([...(existing.includedItemIds ?? []), ...snapshotIds]),
    ];
    const enrollment = await prisma.publicProgramEnrollment.update({
      where: { id: existing.id },
      data: {
        planName,
        amountInr: Math.round(amountInr),
        includedItemIds: mergedIds,
        entitlementsFrozen: true,
        status: PublicProgramEnrollmentStatus.PAID,
        purchasedAt: new Date(),
      },
    });
    return {
      enrollment,
      program: serializeProgram(program, true),
      alreadyPurchased: false,
      upgraded: true,
    };
  }

  // Real program payments are not configured yet. Match the webinar mock
  // checkout by recording the local purchase immediately after confirmation.
  const purchasedAt = new Date();
  const enrollment = await prisma.publicProgramEnrollment.upsert({
    where: {
      programId_userId: {
        programId: program.id,
        userId: input.userId,
      },
    },
    create: {
      programId: program.id,
      userId: input.userId,
      planName,
      amountInr: Math.round(amountInr),
      includedItemIds: snapshotIds,
      entitlementsFrozen: true,
      status: PublicProgramEnrollmentStatus.PAID,
      purchasedAt,
    },
    update: {
      planName,
      amountInr: Math.round(amountInr),
      includedItemIds: snapshotIds,
      entitlementsFrozen: true,
      status: PublicProgramEnrollmentStatus.PAID,
      purchasedAt,
    },
  });

  return {
    enrollment,
    program: serializeProgram(program, true),
    alreadyPurchased: false,
    upgraded: false,
  };
}

export async function createPublicProgram(input: ProgramInput) {
  const cleaned = cleanProgramInput(input);
  const existing = await prisma.publicProgram.findUnique({ where: { slug: cleaned.slug } });
  if (existing) {
    throw ApiError.conflict("A program with this slug already exists", { field: "slug" });
  }
  if (cleaned.status === "published") {
    if (!hasPublishableCurriculum(cleaned.curriculum)) {
      throw ApiError.badRequest(
        "Add at least one module before publishing this program"
      );
    }
    if (!hasPublishablePricingPlans(cleaned.pricingPlans)) {
      throw ApiError.badRequest(
        "Add at least one pricing plan before publishing this program"
      );
    }
    if (!hasValidPublishedQuizzes(cleaned.curriculum)) {
      throw ApiError.badRequest("Published quizzes must contain four-option MCQs with correct answers");
    }
  }
  const data: Prisma.PublicProgramCreateInput = {
    slug: cleaned.slug,
    title: cleaned.title,
    shortDesc: cleaned.shortDesc,
    description: cleaned.description,
    icon: cleaned.icon,
    duration: cleaned.duration,
    projects: cleaned.projects,
    skills: cleaned.skills,
    status: cleaned.status,
    category: cleaned.category,
    thumbnailUrl: cleaned.thumbnailUrl,
    startingPrice: cleaned.startingPrice,
    sortOrder: cleaned.sortOrder,
    curriculum: cleaned.curriculum == null ? undefined : (cleaned.curriculum as Prisma.InputJsonValue),
    certificate: cleaned.certificate ?? undefined,
    pricingPlans: cleaned.pricingPlans ?? undefined,
    highlights: cleaned.highlights,
  };
  return prisma.$transaction(async (tx) => {
    const created = await tx.publicProgram.create({
      data,
      select: selectProgram,
    });
    await syncCurriculumRelations(tx, created.id, cleaned.curriculum, cleaned.status);
    const program = await tx.publicProgram.findUniqueOrThrow({
      where: { id: created.id },
      select: selectProgram,
    });
    return serializeProgram(program, false, true);
  });
}

export async function updatePublicProgram(id: string, input: Partial<ProgramInput>) {
  const existing = await prisma.publicProgram.findUnique({
    where: { id },
    select: selectProgram,
  });
  if (!existing) {
    throw ApiError.notFound("Program not found");
  }

  if (input.slug && input.slug.trim() !== existing.slug) {
    const slugOwner = await prisma.publicProgram.findUnique({ where: { slug: input.slug.trim() } });
    if (slugOwner) {
      throw ApiError.conflict("A program with this slug already exists", { field: "slug" });
    }
  }

  const data: Record<string, unknown> = {};
  if (input.slug !== undefined) data.slug = input.slug.trim();
  if (input.title !== undefined) data.title = input.title.trim();
  if (input.shortDesc !== undefined) data.shortDesc = input.shortDesc?.trim() || null;
  if (input.description !== undefined) data.description = input.description?.trim() || null;
  if (input.icon !== undefined) data.icon = input.icon?.trim() || "BookOpen";
  if (input.duration !== undefined) data.duration = input.duration?.trim() || null;
  if (input.projects !== undefined) data.projects = input.projects?.trim() || null;
  if (input.skills !== undefined) data.skills = input.skills;
  if (input.status !== undefined) data.status = input.status;
  if (input.category !== undefined) data.category = input.category;
  if (input.thumbnailUrl !== undefined) data.thumbnailUrl = input.thumbnailUrl?.trim() || null;
  if (input.startingPrice !== undefined) data.startingPrice = input.startingPrice;
  if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
  const existingCurriculum = effectiveCurriculum(existing);
  const nextCurriculum =
    input.curriculum !== undefined
      ? cleanCurriculum(input.curriculum)
      : existingCurriculum;
  const nextPlans =
    input.pricingPlans !== undefined
      ? sanitizePlanAccess(cleanPricingPlans(input.pricingPlans), nextCurriculum)
      : sanitizePlanAccess(
          cleanPricingPlans(existing.pricingPlans),
          nextCurriculum
        );

  if (input.curriculum !== undefined) {
    data.curriculum = nextCurriculum === null ? Prisma.DbNull : nextCurriculum;
  }
  if (input.certificate !== undefined) {
    const certificate = cleanCertificate(input.certificate);
    data.certificate = certificate === null ? Prisma.DbNull : certificate;
  }
  if (input.pricingPlans !== undefined || input.curriculum !== undefined) {
    data.pricingPlans = nextPlans === null ? Prisma.DbNull : nextPlans;
    const fromPlans = startingPriceFromPlans(nextPlans);
    if (fromPlans != null) data.startingPrice = fromPlans;
  }
  if (input.highlights !== undefined) {
    data.highlights = input.highlights.map((h) => h.trim()).filter(Boolean);
  }

  const nextStatus =
    input.status !== undefined ? String(input.status) : existing.status;

  if (nextStatus === "published") {
    if (!hasPublishableCurriculum(nextCurriculum)) {
      throw ApiError.badRequest(
        "Add at least one module before publishing this program"
      );
    }
    if (!hasPublishablePricingPlans(nextPlans)) {
      throw ApiError.badRequest(
        "Add at least one pricing plan before publishing this program"
      );
    }
    if (!hasValidPublishedQuizzes(nextCurriculum)) {
      throw ApiError.badRequest("Published quizzes must contain four-option MCQs with correct answers");
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.publicProgram.update({
      where: { id },
      data: data as Prisma.PublicProgramUpdateInput,
      select: selectProgram,
    });
    if (input.curriculum !== undefined) {
      await syncCurriculumRelations(tx, id, nextCurriculum, nextStatus);
    }
    const program =
      input.curriculum !== undefined
        ? await tx.publicProgram.findUniqueOrThrow({
            where: { id },
            select: selectProgram,
          })
        : updated;
    return serializeProgram(program, false, true);
  });
}

export async function deletePublicProgram(id: string) {
  const existing = await prisma.publicProgram.findUnique({ where: { id } });
  if (!existing) {
    throw ApiError.notFound("Program not found");
  }
  await prisma.publicProgram.delete({ where: { id } });
  return { id };
}
