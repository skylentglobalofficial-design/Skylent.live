import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";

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
  title: string;
  lessons: CurriculumLesson[];
  kind?: "module" | "assignment" | "quiz";
  /** Assignment / quiz body */
  description?: string;
  instructions?: string;
  resourceUrl?: string;
  videoUrl?: string;
  duration?: string;
  maxMarks?: number;
  links?: { label?: string; url: string }[];
  /** Quiz questions */
  questions?: CurriculumQuestion[];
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
  createdAt: true,
  updatedAt: true,
} as const;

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
  const resourceUrl =
    row.resourceUrl != null && String(row.resourceUrl).trim()
      ? String(row.resourceUrl).trim()
      : undefined;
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

function cleanCurriculum(raw: unknown): CurriculumModule[] | null {
  if (raw == null) return null;
  if (!Array.isArray(raw)) return null;
  const modules = raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const title = String(row.title || "").trim();
      if (!title) return null;
      const lessons = Array.isArray(row.lessons)
        ? (row.lessons.map(cleanLesson).filter(Boolean) as CurriculumLesson[])
        : [];
      const kindRaw = String(row.kind || "module").toLowerCase();
      const kind =
        kindRaw === "assignment" || kindRaw === "quiz" || kindRaw === "module"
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

      const maxMarksRaw = row.maxMarks;
      const maxMarks =
        maxMarksRaw != null && Number.isFinite(Number(maxMarksRaw))
          ? Math.round(Number(maxMarksRaw))
          : undefined;

      return {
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
        resourceUrl:
          row.resourceUrl != null && String(row.resourceUrl).trim()
            ? String(row.resourceUrl).trim()
            : undefined,
        videoUrl:
          row.videoUrl != null && String(row.videoUrl).trim()
            ? String(row.videoUrl).trim()
            : undefined,
        duration:
          row.duration != null && String(row.duration).trim()
            ? String(row.duration).trim()
            : undefined,
        maxMarks,
        links: links.length ? links : undefined,
        questions: cleanQuestions(row.questions),
      };
    })
    .filter(Boolean) as CurriculumModule[];
  return modules;
}

/** At least one curriculum module (kind module or unset) with a title. */
export function hasPublishableCurriculum(curriculum: unknown): boolean {
  const cleaned = cleanCurriculum(curriculum);
  if (!cleaned || cleaned.length === 0) return false;
  return cleaned.some(
    (m) => m.title && (m.kind === "module" || m.kind === undefined || !m.kind)
  );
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
  const brochureUrl =
    row.brochureUrl != null && String(row.brochureUrl).trim()
      ? String(row.brochureUrl).trim()
      : null;
  const templateUrl =
    row.templateUrl != null && String(row.templateUrl).trim()
      ? String(row.templateUrl).trim()
      : null;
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
      return {
        planName,
        price: Math.round(price),
        originalPrice:
          originalPrice != null && Number.isFinite(originalPrice)
            ? Math.round(originalPrice)
            : null,
        features,
        isPopular,
      };
    })
    .filter(Boolean) as PricingPlanInfo[];
  return plans;
}

function cleanProgramInput(input: ProgramInput) {
  const pricingPlans = cleanPricingPlans(input.pricingPlans);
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
    curriculum: cleanCurriculum(input.curriculum),
    certificate: cleanCertificate(input.certificate),
    pricingPlans,
    highlights: (input.highlights ?? []).map((h) => h.trim()).filter(Boolean),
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

export async function getPublicProgramBySlug(slug: string) {
  const program = await prisma.publicProgram.findFirst({
    where: { slug, status: "published" },
    select: selectProgram,
  });
  if (!program) throw ApiError.notFound("Program not found");
  return program;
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
    curriculum: cleaned.curriculum ?? undefined,
    certificate: cleaned.certificate ?? undefined,
    pricingPlans: cleaned.pricingPlans ?? undefined,
    highlights: cleaned.highlights,
  };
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
  if (input.curriculum !== undefined) {
    const curriculum = cleanCurriculum(input.curriculum);
    data.curriculum = curriculum === null ? Prisma.DbNull : curriculum;
  }
  if (input.certificate !== undefined) {
    const certificate = cleanCertificate(input.certificate);
    data.certificate = certificate === null ? Prisma.DbNull : certificate;
  }
  if (input.pricingPlans !== undefined) {
    const pricingPlans = cleanPricingPlans(input.pricingPlans);
    data.pricingPlans = pricingPlans === null ? Prisma.DbNull : pricingPlans;
    // Keep catalogue price in sync with plans
    const fromPlans = startingPriceFromPlans(pricingPlans);
    if (fromPlans != null) data.startingPrice = fromPlans;
  }
  if (input.highlights !== undefined) {
    data.highlights = input.highlights.map((h) => h.trim()).filter(Boolean);
  }

  const nextStatus =
    input.status !== undefined ? String(input.status) : existing.status;
  const nextCurriculum =
    input.curriculum !== undefined
      ? cleanCurriculum(input.curriculum)
      : (existing.curriculum as unknown);
  const nextPlans =
    input.pricingPlans !== undefined
      ? cleanPricingPlans(input.pricingPlans)
      : (existing.pricingPlans as unknown);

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
  }

  return prisma.publicProgram.update({
    where: { id },
    data: data as Prisma.PublicProgramUpdateInput,
    select: selectProgram,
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
