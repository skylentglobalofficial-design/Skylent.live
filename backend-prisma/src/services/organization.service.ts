import { prisma } from "../lib/prisma.js";
import {
  SubscriptionStatus,
  UserRole,
  PaymentStatus,
  StudentFeeStatus,
} from "@prisma/client";
import { tenantCacheTtlSeconds } from "../config/env.js";
import { ApiError } from "../lib/api-error.js";
import { getCachedJson, setCachedJson } from "../lib/redis.js";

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
  const cacheKey = `tenant:${normalized}`;
  const cached = await getCachedJson<Awaited<ReturnType<typeof prisma.organization.findFirst>>>(
    cacheKey
  );

  if (cached) {
    return cached;
  }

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

  await setCachedJson(cacheKey, organization, tenantCacheTtlSeconds);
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

export function updateOrganizationStatus(
  id: string,
  input: { isActive?: boolean; subscriptionStatus?: SubscriptionStatus }
) {
  return prisma.organization.update({
    where: { id },
    data: {
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.subscriptionStatus ? { subscriptionStatus: input.subscriptionStatus } : {}),
    },
  });
}

export function deleteOrganization(id: string) {
  return prisma.organization.delete({
    where: { id },
  });
}

export async function getOrganizationBySlug(slug: string) {
  const organization = await prisma.organization.findUnique({
    where: { slug },
    include: {
      subscriptions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { plan: true },
      },
    },
  });

  if (!organization) return null;

  const [
    students,
    faculty,
    admins,
    parents,
    programs,
    batches,
    courseOfferings,
    feeStructures,
    activeFeeStructures,
    studentFees,
    paidStudentFees,
    pendingInvoices,
    overdueInvoices,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count({ where: { organizationId: organization.id, role: UserRole.STUDENT } }),
    prisma.user.count({ where: { organizationId: organization.id, role: UserRole.FACULTY } }),
    prisma.user.count({ where: { organizationId: organization.id, role: UserRole.ORG_ADMIN } }),
    prisma.user.count({ where: { organizationId: organization.id, role: UserRole.PARENT } }),
    prisma.program.count({ where: { organizationId: organization.id } }),
    prisma.batch.count({ where: { organizationId: organization.id } }),
    prisma.courseOffering.count({ where: { organizationId: organization.id } }),
    prisma.feeStructure.count({ where: { organizationId: organization.id } }),
    prisma.feeStructure.count({ where: { organizationId: organization.id, isActive: true } }),
    prisma.studentFee.count({ where: { organizationId: organization.id } }),
    prisma.studentFee.count({
      where: { organizationId: organization.id, status: StudentFeeStatus.PAID },
    }),
    prisma.invoice.aggregate({
      where: {
        organizationId: organization.id,
        status: { in: [PaymentStatus.PENDING, PaymentStatus.OVERDUE] },
      },
      _sum: { amount: true },
      _count: { _all: true },
    }),
    prisma.invoice.count({
      where: { organizationId: organization.id, status: PaymentStatus.OVERDUE },
    }),
    prisma.activityLog.findMany({
      where: { organizationId: organization.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    }),
  ]);

  const feeStructureMaintained = activeFeeStructures > 0;
  const paymentStructureOk =
    feeStructureMaintained && (studentFees === 0 || paidStudentFees >= 0);

  return {
    ...organization,
    stats: {
      students,
      faculty,
      admins,
      parents,
      programs,
      batches,
      courseOfferings,
      pendingPayment: Number(pendingInvoices._sum.amount || 0),
      pendingInvoiceCount: pendingInvoices._count._all,
      overdueInvoiceCount: overdueInvoices,
      feeStructures,
      activeFeeStructures,
      studentFees,
      paidStudentFees,
      feeStructureMaintained,
      paymentStructureOk,
    },
    recentActivity,
  };
}

export async function inspectOrganization(id: string) {
  const organization = await prisma.organization.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true },
  });
  if (!organization) throw ApiError.notFound("Organization not found");

  const [courseOfferings, placementDrives] = await Promise.all([
    prisma.courseOffering.findMany({
      where: { organizationId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        status: true,
        mode: true,
        batch: { select: { name: true } },
        subject: { select: { name: true, code: true } },
        semester: { select: { name: true } },
        _count: { select: { enrollments: true, contentSections: true } },
        enrollments: {
          orderBy: { student: { name: "asc" } },
          take: 80,
          select: {
            id: true,
            student: {
              select: { name: true, email: true, enrollmentNo: true },
            },
          },
        },
      },
    }),
    prisma.placementDrive.findMany({
      where: { organizationId: id },
      orderBy: { driveDate: "desc" },
      select: {
        id: true,
        title: true,
        driveDate: true,
        lastApplyDate: true,
        ctc: true,
        company: { select: { name: true } },
        jobRoles: { select: { title: true, openings: true } },
        _count: { select: { applications: true } },
      },
    }),
  ]);

  return { organization, courseOfferings, placementDrives };
}
