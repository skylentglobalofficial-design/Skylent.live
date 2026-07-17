import { Router } from "express";
import { UserRole } from "@prisma/client";
import { authenticate, requireOrganization, requireRole } from "../middleware/index.js";
import {
  getFacultyDashboard,
  getOpenStudentDashboard,
  getOrgAdminDashboard,
  getParentDashboard,
  getStudentDashboard,
  getSuperAdminDashboard,
} from "../services/dashboard.service.js";

const router = Router();

router.get(
  "/dashboard/student",
  authenticate,
  requireRole(UserRole.STUDENT),
  requireOrganization,
  async (req, res, next) => {
    try {
      const dashboard = await getStudentDashboard({
        organizationId: req.organizationId!,
        studentId: req.user!.id,
      });
      res.json({ status: "success", data: dashboard });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/dashboard/open-student",
  authenticate,
  requireRole(UserRole.OPEN_STUDENT),
  async (req, res, next) => {
    try {
      const dashboard = await getOpenStudentDashboard({
        studentId: req.user!.id,
      });
      res.json({ status: "success", data: dashboard });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/dashboard/faculty",
  authenticate,
  requireRole(UserRole.FACULTY),
  requireOrganization,
  async (req, res, next) => {
    try {
      const dashboard = await getFacultyDashboard({
        organizationId: req.organizationId!,
        facultyId: req.user!.id,
      });
      res.json({ status: "success", data: dashboard });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/dashboard/parent",
  authenticate,
  requireRole(UserRole.PARENT),
  requireOrganization,
  async (req, res, next) => {
    try {
      const dashboard = await getParentDashboard({
        organizationId: req.organizationId!,
        parentId: req.user!.id,
      });
      res.json({ status: "success", data: dashboard });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/dashboard/admin",
  authenticate,
  requireRole(UserRole.ORG_ADMIN),
  requireOrganization,
  async (req, res, next) => {
    try {
      const dashboard = await getOrgAdminDashboard(req.organizationId!);
      res.json({ status: "success", data: dashboard });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/dashboard/superadmin",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const dashboard = await getSuperAdminDashboard();
      res.json({ status: "success", data: dashboard });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
