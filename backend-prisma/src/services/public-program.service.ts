import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";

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
  createdAt: true,
  updatedAt: true,
} as const;

function cleanProgramInput(input: ProgramInput) {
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
    startingPrice: input.startingPrice ?? null,
    sortOrder: input.sortOrder ?? 0,
  };
}

export function listPublicPrograms() {
  return prisma.publicProgram.findMany({
    where: { status: "published" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: selectProgram,
  });
}

export function listAdminPrograms() {
  return prisma.publicProgram.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: selectProgram,
  });
}

export async function createPublicProgram(input: ProgramInput) {
  const data = cleanProgramInput(input);
  const existing = await prisma.publicProgram.findUnique({ where: { slug: data.slug } });
  if (existing) {
    throw ApiError.conflict("A program with this slug already exists", { field: "slug" });
  }
  return prisma.publicProgram.create({ data, select: selectProgram });
}

export async function updatePublicProgram(id: string, input: Partial<ProgramInput>) {
  const existing = await prisma.publicProgram.findUnique({ where: { id } });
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

  return prisma.publicProgram.update({ where: { id }, data, select: selectProgram });
}
