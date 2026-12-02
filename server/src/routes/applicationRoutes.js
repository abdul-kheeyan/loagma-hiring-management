// Application, resume, stage, note, and timeline REST routes.
import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validate } from "../middleware/validate.js";
import { resumeUpload, verifyResumeFile } from "../middleware/upload.js";
import { idParamsSchema } from "../utils/validation.js";
import {
  applicationListSchema,
  changeStageController,
  getApplicationController,
  getResumeController,
  listApplicationsController,
  stageChangeSchema,
  uploadResumeController,
} from "../controllers/applicationController.js";
import {
  createNoteController,
  createNoteSchema,
  listNotesController,
} from "../controllers/noteController.js";
import { getTimelineController } from "../controllers/activityController.js";

export const applicationRoutes = Router();

applicationRoutes.get(
  "/",
  validate(applicationListSchema, "query"),
  asyncHandler(listApplicationsController),
);
applicationRoutes.get("/:id", validate(idParamsSchema, "params"), asyncHandler(getApplicationController));
applicationRoutes.get("/:id/resume", validate(idParamsSchema, "params"), asyncHandler(getResumeController));
applicationRoutes.post(
  "/:id/resume",
  validate(idParamsSchema, "params"),
  resumeUpload.single("resume"),
  verifyResumeFile,
  asyncHandler(uploadResumeController),
);
applicationRoutes.patch(
  "/:id/stage",
  validate(idParamsSchema, "params"),
  validate(stageChangeSchema),
  asyncHandler(changeStageController),
);
applicationRoutes.get("/:id/notes", validate(idParamsSchema, "params"), asyncHandler(listNotesController));
applicationRoutes.post(
  "/:id/notes",
  validate(idParamsSchema, "params"),
  validate(createNoteSchema),
  asyncHandler(createNoteController),
);
applicationRoutes.get("/:id/timeline", validate(idParamsSchema, "params"), asyncHandler(getTimelineController));
