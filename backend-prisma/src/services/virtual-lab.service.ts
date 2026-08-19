import { randomUUID } from "node:crypto";
import {
  Prisma,
  PublicProgramEnrollmentStatus,
  VirtualLabAttemptStatus,
  VirtualLabLanguage,
  VirtualLabStatus,
} from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";

const labSummarySelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  language: true,
  instructions: true,
  starterCode: true,
  difficulty: true,
  datasetDefinition: true,
  visibleChecks: true,
  status: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
} as const;

function jsonValue(value: unknown) {
  return value == null ? Prisma.DbNull : (value as Prisma.InputJsonValue);
}

function cleanText(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

function assertLabContent(input: {
  title?: string;
  slug?: string;
  instructions?: string;
  starterCode?: string;
  language?: string;
}) {
  if (input.title !== undefined && !cleanText(input.title, 180)) {
    throw ApiError.badRequest("Lab title is required");
  }
  if (input.slug !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanText(input.slug, 120))) {
    throw ApiError.badRequest("Lab slug must contain lowercase letters, numbers, and hyphens");
  }
  if (input.instructions !== undefined && !cleanText(input.instructions, 12000)) {
    throw ApiError.badRequest("Lab instructions are required");
  }
  if (input.starterCode !== undefined && !String(input.starterCode).trim()) {
    throw ApiError.badRequest("Starter code is required");
  }
  if (input.language !== undefined && !Object.values(VirtualLabLanguage).includes(input.language as VirtualLabLanguage)) {
    throw ApiError.badRequest("Unsupported lab language");
  }
}

function serializeLab(lab: any, userId?: string) {
  const latest = Array.isArray(lab.attempts) ? lab.attempts[0] : undefined;
  const { attempts: _attempts, ...base } = lab;
  return {
    ...base,
    programs: (lab.programs || []).map((link: any) => ({
      id: link.id,
      sortOrder: link.sortOrder,
      required: link.required,
      points: link.points,
      program: link.program,
    })),
    latestAttempt: userId && latest
      ? {
          id: latest.id,
          status: latest.status,
          score: latest.score,
          passed: latest.passed,
          output: latest.output,
          error: latest.error,
          durationMs: latest.durationMs,
          submittedAt: latest.submittedAt,
          createdAt: latest.createdAt,
        }
      : null,
  };
}

const learnerInclude = (userId: string) => ({
  programs: {
    where: { program: { status: "published" } },
    orderBy: { sortOrder: "asc" as const },
    select: {
      id: true,
      sortOrder: true,
      required: true,
      points: true,
      program: { select: { id: true, slug: true, title: true } },
    },
  },
  attempts: {
    where: { userId },
    orderBy: { createdAt: "desc" as const },
    take: 1,
    select: {
      id: true,
      status: true,
      score: true,
      passed: true,
      output: true,
      error: true,
      durationMs: true,
      submittedAt: true,
      createdAt: true,
    },
  },
});

export async function listVirtualLabs(userId: string) {
  const labs = await prisma.virtualLab.findMany({
    where: { status: VirtualLabStatus.PUBLISHED },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { ...labSummarySelect, ...learnerInclude(userId) },
  });
  return labs.map((lab) => serializeLab(lab, userId));
}

export async function getVirtualLabBySlug(slug: string, userId: string) {
  const lab = await prisma.virtualLab.findFirst({
    where: { slug, status: VirtualLabStatus.PUBLISHED },
    select: { ...labSummarySelect, ...learnerInclude(userId) },
  });
  if (!lab) throw ApiError.notFound("Virtual lab not found");
  return serializeLab(lab, userId);
}

export async function listVirtualLabAttempts(input: { userId: string; labId: string }) {
  const lab = await prisma.virtualLab.findFirst({ where: { id: input.labId, status: VirtualLabStatus.PUBLISHED }, select: { id: true } });
  if (!lab) throw ApiError.notFound("Virtual lab not found");
  return prisma.virtualLabAttempt.findMany({
    where: { labId: input.labId, userId: input.userId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      engine: true,
      status: true,
      output: true,
      error: true,
      score: true,
      passed: true,
      durationMs: true,
      submittedAt: true,
      createdAt: true,
    },
  });
}

export async function createVirtualLabAttempt(input: {
  userId: string;
  labId: string;
  programId?: string;
  sourceCode: string;
  engine?: string;
  status?: string;
  output?: string | null;
  error?: string | null;
  score?: number | null;
  passed?: boolean;
  durationMs?: number | null;
  submitted?: boolean;
}) {
  const lab = await prisma.virtualLab.findFirst({
    where: { id: input.labId, status: VirtualLabStatus.PUBLISHED },
    select: { id: true },
  });
  if (!lab) throw ApiError.notFound("Virtual lab not found");

  let programId: string | undefined;
  if (input.programId) {
    const link = await prisma.publicProgramLab.findFirst({
      where: {
        labId: input.labId,
        programId: input.programId,
        program: {
          status: "published",
          enrollments: { some: { userId: input.userId, status: PublicProgramEnrollmentStatus.PAID } },
        },
      },
      select: { programId: true },
    });
    if (!link) throw ApiError.forbidden("This lab is not included in your enrolled program");
    programId = link.programId;
  }

  const sourceCode = String(input.sourceCode || "");
  if (!sourceCode.trim()) throw ApiError.badRequest("Code cannot be empty");
  if (sourceCode.length > 100_000) throw ApiError.badRequest("Code is too large");

  const status = input.status && Object.values(VirtualLabAttemptStatus).includes(input.status as VirtualLabAttemptStatus)
    ? (input.status as VirtualLabAttemptStatus)
    : input.submitted
      ? VirtualLabAttemptStatus.SUBMITTED
      : input.error
        ? VirtualLabAttemptStatus.FAILED
        : VirtualLabAttemptStatus.COMPLETED;
  const score = input.score == null ? null : Math.max(0, Math.min(100, Math.round(input.score)));

  return prisma.virtualLabAttempt.create({
    data: {
      id: randomUUID(),
      labId: input.labId,
      userId: input.userId,
      programId,
      sourceCode,
      engine: cleanText(input.engine || "browser", 40) || "browser",
      status,
      output: input.output == null ? null : String(input.output).slice(0, 50_000),
      error: input.error == null ? null : String(input.error).slice(0, 10_000),
      score,
      passed: Boolean(input.passed),
      durationMs: input.durationMs == null ? null : Math.max(0, Math.min(300_000, Math.round(input.durationMs))),
      submittedAt: input.submitted ? new Date() : null,
    },
    select: {
      id: true,
      status: true,
      score: true,
      passed: true,
      output: true,
      error: true,
      durationMs: true,
      submittedAt: true,
      createdAt: true,
    },
  });
}

export async function listAdminVirtualLabs() {
  return prisma.virtualLab.findMany({
    orderBy: [{ status: "asc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      ...labSummarySelect,
      programs: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, programId: true, sortOrder: true, required: true, points: true, program: { select: { id: true, slug: true, title: true } } },
      },
    },
  });
}

export async function createVirtualLab(input: {
  slug: string;
  title: string;
  description?: string | null;
  language: VirtualLabLanguage;
  instructions: string;
  starterCode: string;
  difficulty?: string;
  datasetDefinition?: unknown;
  visibleChecks?: unknown;
  status?: VirtualLabStatus;
  sortOrder?: number;
}) {
  assertLabContent(input);
  return prisma.virtualLab.create({
    data: {
      slug: cleanText(input.slug, 120),
      title: cleanText(input.title, 180),
      description: input.description ? cleanText(input.description, 4000) : null,
      language: input.language,
      instructions: cleanText(input.instructions, 12000),
      starterCode: String(input.starterCode).slice(0, 100_000),
      difficulty: cleanText(input.difficulty || "beginner", 40) || "beginner",
      datasetDefinition: input.datasetDefinition == null ? undefined : jsonValue(input.datasetDefinition),
      visibleChecks: input.visibleChecks == null ? undefined : jsonValue(input.visibleChecks),
      status: input.status || VirtualLabStatus.DRAFT,
      sortOrder: input.sortOrder ?? 0,
    },
    select: labSummarySelect,
  });
}

export async function updateVirtualLab(id: string, input: Partial<Parameters<typeof createVirtualLab>[0]>) {
  const existing = await prisma.virtualLab.findUnique({ where: { id }, select: labSummarySelect });
  if (!existing) throw ApiError.notFound("Virtual lab not found");
  assertLabContent(input);
  const data: Prisma.VirtualLabUpdateInput = {};
  if (input.slug !== undefined) data.slug = cleanText(input.slug, 120);
  if (input.title !== undefined) data.title = cleanText(input.title, 180);
  if (input.description !== undefined) data.description = input.description ? cleanText(input.description, 4000) : null;
  if (input.language !== undefined) data.language = input.language;
  if (input.instructions !== undefined) data.instructions = cleanText(input.instructions, 12000);
  if (input.starterCode !== undefined) data.starterCode = String(input.starterCode).slice(0, 100_000);
  if (input.difficulty !== undefined) data.difficulty = cleanText(input.difficulty, 40) || "beginner";
  if (input.datasetDefinition !== undefined) data.datasetDefinition = jsonValue(input.datasetDefinition);
  if (input.visibleChecks !== undefined) data.visibleChecks = jsonValue(input.visibleChecks);
  if (input.status !== undefined) data.status = input.status;
  if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
  return prisma.virtualLab.update({ where: { id }, data, select: labSummarySelect });
}

export async function upsertProgramLab(input: { programId: string; labId: string; sortOrder?: number; required?: boolean; points?: number }) {
  const [program, lab] = await Promise.all([
    prisma.publicProgram.findUnique({ where: { id: input.programId }, select: { id: true } }),
    prisma.virtualLab.findUnique({ where: { id: input.labId }, select: { id: true } }),
  ]);
  if (!program || !lab) throw ApiError.notFound("Program or virtual lab not found");
  return prisma.publicProgramLab.upsert({
    where: { programId_labId: { programId: input.programId, labId: input.labId } },
    update: { sortOrder: input.sortOrder ?? 0, required: Boolean(input.required), points: Math.max(0, Math.min(10000, Math.round(input.points ?? 100))) },
    create: { programId: input.programId, labId: input.labId, sortOrder: input.sortOrder ?? 0, required: Boolean(input.required), points: Math.max(0, Math.min(10000, Math.round(input.points ?? 100))) },
  });
}

export async function removeProgramLab(programId: string, labId: string) {
  await prisma.publicProgramLab.deleteMany({ where: { programId, labId } });
  return { programId, labId };
}
