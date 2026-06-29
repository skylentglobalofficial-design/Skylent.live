import { Router } from "express";
import { checkDatabaseHealth } from "../lib/prisma.js";
import { checkRedisHealth } from "../lib/redis.js";
import { isStorageConfigured } from "../lib/storage.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json({ status: "OK", service: "edunexus-prisma-api" });
});

router.get("/api/health", (_req, res) => {
  res.json({ status: "OK", service: "edunexus-prisma-api" });
});

router.get("/api/ready", async (_req, res) => {
  const [database, redis] = await Promise.all([checkDatabaseHealth(), checkRedisHealth()]);
  const ready = database.healthy && redis.healthy;

  res.status(ready ? 200 : 503).json({
    status: ready ? "READY" : "NOT_READY",
    database,
    redis,
    storage: {
      configured: isStorageConfigured(),
    },
  });
});

export default router;
