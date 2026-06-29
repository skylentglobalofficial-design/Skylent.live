import { Router } from "express";

const router = Router();

router.get("/", (_req, res) => {
  res.json({ status: "OK", service: "edunexus-prisma-api" });
});

router.get("/api/health", (_req, res) => {
  res.json({ status: "OK", service: "edunexus-prisma-api" });
});

export default router;
