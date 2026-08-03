import { Router } from "express";
import { authenticate } from "../middleware/index.js";

const router = Router();

router.post("/", authenticate, (_req, res) => {
  return res.status(503).json({
    status: "error",
    code: "STORAGE_NOT_CONFIGURED",
    message: "Uploads are not configured yet",
  });
});

export default router;
