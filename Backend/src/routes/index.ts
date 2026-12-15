import { Router } from "express";
import authRoutes from "./auth.routes";
import filesRoutes from "./files.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.use("/auth", authRoutes);
router.use("/files", filesRoutes);

export default router;