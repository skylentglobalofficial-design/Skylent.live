import { Router } from "express";
import healthRoutes from "./health.js";
import authRoutes from "./auth.js";
import organizationRoutes from "./organizations.js";
import userRoutes from "./users.js";
import academicRoutes from "./academic.js";
import storageRoutes from "./storage.js";
import assessmentRoutes from "./assessments.js";
import contentRoutes from "./content.js";
import attendanceRoutes from "./attendance.js";
import timetableRoutes from "./timetable.js";
import dashboardRoutes from "./dashboard.js";
import billingRoutes from "./billing.js";
import communicationRoutes from "./communication.js";
import studentInfoRoutes from "./student-info.js";
import assignmentRoutes from "./assignments.js";
import feedbackRoutes from "./feedback.js";

const router = Router();

router.use(healthRoutes);
router.use("/api/auth", authRoutes);
router.use("/api/organizations", organizationRoutes);
router.use("/api/users", userRoutes);
router.use("/api/storage", storageRoutes);
router.use("/api", assessmentRoutes);
router.use("/api", contentRoutes);
router.use("/api", attendanceRoutes);
router.use("/api", timetableRoutes);
router.use("/api", dashboardRoutes);
router.use("/api", billingRoutes);
router.use("/api", communicationRoutes);
router.use("/api", studentInfoRoutes);
router.use("/api", assignmentRoutes);
router.use("/api", feedbackRoutes);
router.use("/api", academicRoutes);

export default router;
