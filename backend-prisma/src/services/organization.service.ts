import { prisma } from "../lib/prisma.js";
import { ApiError } from "../lib/api-error.js";

export async function createOrganization(input: {
  name: string;
  slug: string;
  email?: string;
  phone?: string;
  website?: string;
  logoUrl?: string;
}) {
  const existing = await prisma.organization.findUnique({
    where: { slug: input.slug },
  });

  if (existing) {
    throw ApiError.conflict("Organization slug already exists", { field: "slug" });
  }

  return prisma.organization.create({
    data: {
      ...input,
      domains: {
        create: {
          domain: `${input.slug}.edunexus.local`,
          isPrimary: true,
        },
      },
      branding: {
        create: {
          portalName: input.name,
          logoUrl: input.logoUrl,
        },
      },
    },
    include: {
      domains: true,
      branding: true,
    },
  });
}

export function listOrganizations() {
  return prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      domains: true,
      branding: true,
    },
  });
}

export async function getOrganization(id: string) {
  const organization = await prisma.organization.findUnique({
    where: { id },
    include: {
      domains: true,
      branding: true,
      subscriptions: {
        include: { plan: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!organization) {
    throw ApiError.notFound("Organization not found");
  }

  return organization;
}

export async function resolveTenant(hostOrDomain: string) {
  const normalized = hostOrDomain.split(":")[0].toLowerCase();
  const slug = normalized.split(".")[0];

  const organization = await prisma.organization.findFirst({
    where: {
      isActive: true,
      OR: [
        { slug },
        {
          domains: {
            some: { domain: normalized },
          },
        },
      ],
    },
    include: {
      domains: true,
      branding: true,
    },
  });

  if (!organization) {
    throw ApiError.notFound("Tenant not found");
  }

  return organization;
}

export function addOrganizationDomain(input: {
  organizationId: string;
  domain: string;
  isPrimary?: boolean;
}) {
  return prisma.organizationDomain.create({
    data: {
      organizationId: input.organizationId,
      domain: input.domain.toLowerCase(),
      isPrimary: input.isPrimary ?? false,
    },
  });
}

export function updateOrganizationBranding(input: {
  organizationId: string;
  portalName?: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  supportEmail?: string;
  supportPhone?: string;
}) {
  const { organizationId, ...branding } = input;

  return prisma.organizationBranding.upsert({
    where: { organizationId },
    create: { organizationId, ...branding },
    update: branding,
  });
}
