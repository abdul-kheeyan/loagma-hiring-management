// HTTP adapter for application endpoints.
import path from "node:path";
import { z } from "zod";
import { idParamsSchema } from "../utils/validation.js";
import { AppError } from "../utils/errors.js";
import {
  changeApplicationStage,
  getApplication,
  getLocalResumeFile,
  isSafeExternalResumeUrl,
  listApplications,
  saveApplicationResume,
} from "../services/applicationService.js";

export const applicationListSchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  jobId: z.union([idParamsSchema.shape.id, z.literal("")]).optional(),
  stage: z.string().trim().max(80).optional().default(""),
  startDate: z.string().datetime({ offset: true }).optional(),
  endDate: z.string().datetime({ offset: true }).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  sort: z.enum(["newest", "oldest"]).optional().default("newest"),
}).superRefine((query, context) => {
  if (
    query.startDate
    && query.endDate
    && new Date(query.startDate) > new Date(query.endDate)
  ) {
    context.addIssue({
      code: "custom",
      path: ["endDate"],
      message: "End date must be on or after start date",
    });
  }
});

export const stageChangeSchema = z.object({ stage: z.string().trim().min(1).max(80) });

export async function listApplicationsController(request, response) {
  response.json({ success: true, data: await listApplications(request.validated) });
}

export async function getApplicationController(request, response) {
  response.json({ success: true, data: await getApplication(request.params.id) });
}

export async function changeStageController(request, response) {
  response.json({
    success: true,
    data: await changeApplicationStage(request.params.id, request.validated.stage),
  });
}

/** Streams a server-managed resume or redirects to an external resume URL. */
export async function getResumeController(request, response) {
  const application = await getApplication(request.params.id);
  if (application.resume?.storageType === "external" && application.resume.externalUrl) {
    if (!isSafeExternalResumeUrl(application.resume.externalUrl)) {
      throw new AppError(422, "INVALID_RESUME_URL", "External resume URL must use HTTPS");
    }
    response.redirect(application.resume.externalUrl);
    return;
  }
  const filePath = getLocalResumeFile(application);
  if (!filePath) throw new AppError(404, "RESUME_NOT_AVAILABLE", "Resume file is missing or unavailable");
  response.download(
    filePath,
    application.resume.originalFilename ?? path.basename(filePath),
  );
}

/** Replaces an application's resume with one validated local upload. */
export async function uploadResumeController(request, response) {
  const application = await saveApplicationResume(request.params.id, request.file);
  response.status(200).json({ success: true, data: application });
}
