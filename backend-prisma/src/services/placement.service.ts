import { PlacementStage, UserRole } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

type Actor = {
  id: string;
  role: UserRole;
  organizationId?: string | null;
};

function isPlacementManager(actor: Actor) {
  return actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.ORG_ADMIN;
}

function assertCanManagePlacement(actor: Actor) {
  if (!isPlacementManager(actor)) {
    throw ApiError.forbidden("Only organization admins can manage placements");
  }
}

export function listCompanies() {
  return prisma.company.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { placementDrives: true } } },
  });
}

export function createCompany(input: {
  actor: Actor;
  name: string;
  logoUrl?: string;
  website?: string;
  industry?: string;
  description?: string;
}) {
  assertCanManagePlacement(input.actor);

  return prisma.company.create({
    data: {
      name: input.name,
      logoUrl: input.logoUrl,
      website: input.website,
      industry: input.industry,
      description: input.description,
    },
  });
}

export async function createPlacementDrive(input: {
  organizationId: string;
  actor: Actor;
  title: string;
  companyId: string;
  description?: string;
  eligibilityCriteria?: string;
  driveDate: Date;
  lastApplyDate: Date;
  ctc?: string;
  jobRoles?: Array<{
    title: string;
    description?: string;
    openings?: number;
  }>;
}) {
  assertCanManagePlacement(input.actor);

  const company = await prisma.company.findUnique({
    where: { id: input.companyId },
    select: { id: true },
  });

  if (!company) {
    throw ApiError.notFound("Company not found");
  }

  if (input.lastApplyDate > input.driveDate) {
    throw ApiError.badRequest("lastApplyDate cannot be after driveDate");
  }

  return prisma.placementDrive.create({
    data: {
      organizationId: input.organizationId,
      title: input.title,
      companyId: input.companyId,
      description: input.description,
      eligibilityCriteria: input.eligibilityCriteria,
      driveDate: input.driveDate,
      lastApplyDate: input.lastApplyDate,
      ctc: input.ctc,
      jobRoles: {
        create: input.jobRoles?.map((role) => ({
          title: role.title,
          description: role.description,
          openings: role.openings ?? 1,
        })),
      },
    },
    include: {
      company: true,
      jobRoles: true,
    },
  });
}

export function listPlacementDrives(input: {
  organizationId: string;
  companyId?: string;
  upcomingOnly?: boolean;
}) {
  return prisma.placementDrive.findMany({
    where: {
      organizationId: input.organizationId,
      companyId: input.companyId,
      ...(input.upcomingOnly ? { driveDate: { gte: new Date() } } : {}),
    },
    orderBy: { driveDate: "asc" },
    include: {
      company: true,
      jobRoles: true,
      _count: { select: { applications: true } },
    },
  });
}

export async function getPlacementDrive(input: {
  organizationId: string;
  driveId: string;
  actor: Actor;
}) {
  const drive = await prisma.placementDrive.findFirst({
    where: { id: input.driveId, organizationId: input.organizationId },
    include: {
      company: true,
      jobRoles: true,
      applications:
        isPlacementManager(input.actor)
          ? {
              include: {
                student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
                jobRole: true,
              },
              orderBy: { appliedAt: "desc" },
            }
          : input.actor.role === UserRole.STUDENT
            ? { where: { studentId: input.actor.id }, include: { jobRole: true } }
            : false,
    },
  });

  if (!drive) {
    throw ApiError.notFound("Placement drive not found");
  }

  return drive;
}

export async function addJobRole(input: {
  organizationId: string;
  actor: Actor;
  driveId: string;
  title: string;
  description?: string;
  openings?: number;
}) {
  assertCanManagePlacement(input.actor);

  const drive = await prisma.placementDrive.findFirst({
    where: { id: input.driveId, organizationId: input.organizationId },
    select: { id: true },
  });

  if (!drive) {
    throw ApiError.notFound("Placement drive not found");
  }

  return prisma.jobRole.create({
    data: {
      driveId: input.driveId,
      title: input.title,
      description: input.description,
      openings: input.openings ?? 1,
    },
  });
}

export async function applyForPlacementDrive(input: {
  organizationId: string;
  actor: Actor;
  driveId: string;
  jobRoleId: string;
}) {
  if (input.actor.role !== UserRole.STUDENT) {
    throw ApiError.forbidden("Only students can apply for placement drives");
  }

  const drive = await prisma.placementDrive.findFirst({
    where: { id: input.driveId, organizationId: input.organizationId },
    include: { jobRoles: { where: { id: input.jobRoleId }, select: { id: true } } },
  });

  if (!drive) {
    throw ApiError.notFound("Placement drive not found");
  }

  if (drive.jobRoles.length === 0) {
    throw ApiError.badRequest("Job role does not belong to this placement drive");
  }

  if (drive.lastApplyDate < new Date()) {
    throw ApiError.badRequest("Application deadline has passed");
  }

  const student = await prisma.user.findFirst({
    where: { id: input.actor.id, organizationId: input.organizationId, role: UserRole.STUDENT },
    select: { id: true },
  });

  if (!student) {
    throw ApiError.notFound("Student not found");
  }

  return prisma.placementApplication.create({
    data: {
      driveId: input.driveId,
      jobRoleId: input.jobRoleId,
      studentId: input.actor.id,
    },
    include: {
      drive: { include: { company: true } },
      jobRole: true,
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
    },
  });
}

export function listPlacementApplications(input: {
  organizationId: string;
  actor: Actor;
  driveId?: string;
  studentId?: string;
  stage?: PlacementStage;
}) {
  return prisma.placementApplication.findMany({
    where: {
      driveId: input.driveId,
      stage: input.stage,
      drive: { organizationId: input.organizationId },
      ...(isPlacementManager(input.actor)
        ? { studentId: input.studentId }
        : { studentId: input.actor.id }),
    },
    orderBy: { appliedAt: "desc" },
    include: {
      drive: { include: { company: true } },
      jobRole: true,
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
    },
  });
}

export async function updatePlacementApplication(input: {
  organizationId: string;
  actor: Actor;
  applicationId: string;
  stage?: PlacementStage;
  offerLetterUrl?: string | null;
  ctcOffered?: string | null;
}) {
  assertCanManagePlacement(input.actor);

  const application = await prisma.placementApplication.findFirst({
    where: {
      id: input.applicationId,
      drive: { organizationId: input.organizationId },
    },
    select: { id: true },
  });

  if (!application) {
    throw ApiError.notFound("Placement application not found");
  }

  return prisma.placementApplication.update({
    where: { id: input.applicationId },
    data: {
      stage: input.stage,
      offerLetterUrl: input.offerLetterUrl,
      ctcOffered: input.ctcOffered,
    },
    include: {
      drive: { include: { company: true } },
      jobRole: true,
      student: { select: { id: true, name: true, email: true, enrollmentNo: true } },
    },
  });
}
