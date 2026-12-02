// Job REST routes.
import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { idParamsSchema } from "../utils/validation.js";
import { getJobController, listJobsController } from "../controllers/jobController.js";

export const jobRoutes = Router();
jobRoutes.get("/", asyncHandler(listJobsController));
jobRoutes.get("/:id", validate(idParamsSchema, "params"), asyncHandler(getJobController));
