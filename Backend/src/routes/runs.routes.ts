import { Router } from "express";
import * as runsController from "../controllers/runs.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { createRunSchema } from "../validators/run.schema";

const router = Router();

router.use(requireAuth);

router.post("/", validate(createRunSchema), runsController.create);
router.get("/", runsController.list);
router.get("/:id", runsController.get);
router.get("/:id/logs", runsController.logs);

export default router;