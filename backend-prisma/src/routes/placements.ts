import { Router } from "express";
import { PlacementStage, UserRole } from "@prisma/client";
import { z } from "zod";
import { authenticate, requireOrganization, requireRole, validate } from "../middleware/index.js";
import {
  addJobRole,
  applyForPlacementDrive,
  createCompany,
  createPlacementDrive,
  getPlacementDrive,
  listCompanies,
  listPlacementApplications,
  listPlacementDrives,
  updatePlacementApplication,
} from "../services/placement.service.js";

const router = Router();

const companySchema = z.object({
  name: z.string().min(1),
  logoUrl: z.string().url().optional(),
  website: z.string().url().optional(),
  industry: z.string().optional(),
  description: z.string().optional(),
});

const jobRoleSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  openings: z.coerce.number().int().min(1).optional(),
});

const driveSchema = z.object({
  title: z.string().min(1),
  companyId: z.string().uuid(),
  description: z.string().optional(),
  eligibilityCriteria: z.string().optional(),
  driveDate: z.coerce.date(),
  lastApplyDate: z.coerce.date(),
  ctc: z.string().optional(),
  jobRoles: z.array(jobRoleSchema).optional(),
});

const driveQuerySchema = z.object({
  companyId: z.string().uuid().optional(),
  upcomingOnly: z.coerce.boolean().optional(),
});

const driveParamsSchema = z.object({
  id: z.string().uuid(),
});

const applicationParamsSchema = z.object({
  id: z.string().uuid(),
});

const applicationSchema = z.object({
  jobRoleId: z.string().uuid(),
});

const applicationQuerySchema = z.object({
  driveId: z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
  stage: z.nativeEnum(PlacementStage).optional(),
});

const updateApplicationSchema = z.object({
  stage: z.nativeEnum(PlacementStage).optional(),
  offerLetterUrl: z.string().url().nullable().optional(),
  ctcOffered: z.string().nullable().optional(),
});

router.get("/placements/companies", authenticate, requireOrganization, async (_req, res, next) => {
  try {
    res.json({ status: "success", data: await listCompanies() });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/placements/companies",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: companySchema }),
  async (req, res, next) => {
    try {
      const company = await createCompany({ ...req.body, actor: req.user! });
      res.status(201).json({ status: "success", data: company });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/placements/drives",
  authenticate,
  requireOrganization,
  validate({ query: driveQuerySchema }),
  async (req, res, next) => {
    try {
      const drives = await listPlacementDrives({
        organizationId: req.organizationId!,
        companyId: req.query.companyId as string | undefined,
        upcomingOnly: req.query.upcomingOnly as boolean | undefined,
      });
      res.json({ status: "success", data: drives });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/placements/drives",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ body: driveSchema }),
  async (req, res, next) => {
    try {
      const drive = await createPlacementDrive({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
      });
      res.status(201).json({ status: "success", data: drive });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/placements/drives/:id",
  authenticate,
  requireOrganization,
  validate({ params: driveParamsSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const drive = await getPlacementDrive({
        organizationId: req.organizationId!,
        driveId: id,
        actor: req.user!,
      });
      res.json({ status: "success", data: drive });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/placements/drives/:id/job-roles",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: driveParamsSchema, body: jobRoleSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const role = await addJobRole({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        driveId: id,
      });
      res.status(201).json({ status: "success", data: role });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/placements/drives/:id/apply",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  validate({ params: driveParamsSchema, body: applicationSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const application = await applyForPlacementDrive({
        organizationId: req.organizationId!,
        actor: req.user!,
        driveId: id,
        jobRoleId: req.body.jobRoleId,
      });
      res.status(201).json({ status: "success", data: application });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/placements/applications",
  authenticate,
  requireOrganization,
  validate({ query: applicationQuerySchema }),
  async (req, res, next) => {
    try {
      const applications = await listPlacementApplications({
        organizationId: req.organizationId!,
        actor: req.user!,
        driveId: req.query.driveId as string | undefined,
        studentId: req.query.studentId as string | undefined,
        stage: req.query.stage as PlacementStage | undefined,
      });
      res.json({ status: "success", data: applications });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/placements/applications/:id",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  requireOrganization,
  validate({ params: applicationParamsSchema, body: updateApplicationSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as { id: string };
      const application = await updatePlacementApplication({
        ...req.body,
        organizationId: req.organizationId!,
        actor: req.user!,
        applicationId: id,
      });
      res.json({ status: "success", data: application });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
