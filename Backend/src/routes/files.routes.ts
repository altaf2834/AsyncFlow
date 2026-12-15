import { Router } from "express";
import * as filesController from "../controllers/files.controller";
import { requireAuth } from "../middleware/auth";
import { uploadSingle } from "../middleware/upload";

const router = Router();

router.use(requireAuth);

router.post("/", uploadSingle, filesController.upload);
router.get("/", filesController.list);
router.get("/:id", filesController.get);
router.get("/:id/download", filesController.download);
router.delete("/:id", filesController.remove);

export default router;