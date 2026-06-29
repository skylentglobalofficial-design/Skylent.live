import { Router } from "express";
import healthRoutes from "./health.js";
import authRoutes from "./auth.js";
import organizationRoutes from "./organizations.js";
import userRoutes from "./users.js";
import academicRoutes from "./academic.js";

const router = Router();

router.use(healthRoutes);
router.use("/api/auth", authRoutes);
router.use("/api/organizations", organizationRoutes);
router.use("/api/users", userRoutes);
router.use("/api", academicRoutes);

export default router;
