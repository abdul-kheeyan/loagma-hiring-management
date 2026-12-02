// Implements bounded application queries and stage-transition business rules.
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { Application, Applicant, Job } from "../models/index.js";
import { environment } from "../config/environment.js";
import { AppError, NotFoundError } from "../utils/errors.js";
import { escapeRegex } from "../utils/validation.js";

async function removeUploadedFile(filePath) {
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Could not remove uploaded resume file", error);
  }
}

export async function listApplications(query) {
  const filters = {};
  if (query.jobId) filters.job = new mongoose.Types.ObjectId(query.jobId);
  if (query.stage) filters.currentStage = query.stage;
  if (query.startDate || query.endDate) {
    const dateFilter = {};
    if (query.startDate) dateFilter.$gte = new Date(query.startDate);
    if (query.endDate) dateFilter.$lte = new Date(query.endDate);
    filters.appliedAt = dateFilter;
  }
  const pipeline = [
    { $match: filters },
    {
      $lookup: {
        from: Applicant.collection.name,
        localField: "applicant",
        foreignField: "_id",
        as: "applicant",
      },
    },
    { $unwind: "$applicant" },
  ];
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    pipeline.push(
      {
        $match: {
          $or: [
            { "applicant.fullName": pattern },
            { "applicant.email": pattern },
            { "applicant.phone": pattern },
          ],
        },
      },
    );
  }

  // Faceting returns the bounded page and its exact total from the same filtered set.
  const skip = (query.page - 1) * query.limit;
  const direction = query.sort === "oldest" ? 1 : -1;
  pipeline.push({
    $facet: {
      items: [
        { $sort: { appliedAt: direction, _id: direction } },
        { $skip: skip },
        { $limit: query.limit },
        {
          $lookup: {
            from: Job.collection.name,
            localField: "job",
            foreignField: "_id",
            as: "job",
          },
        },
        { $unwind: "$job" },
        {
          $project: {
            _id: 1,
            applicant: {
              _id: "$applicant._id",
              fullName: "$applicant.fullName",
              email: "$applicant.email",
              phone: "$applicant.phone",
            },
            job: {
              _id: "$job._id",
              title: "$job.title",
              department: "$job.department",
              location: "$job.location",
              stages: "$job.stages",
            },
            resume: 1,
            coverLetter: 1,
            currentStage: 1,
            appliedAt: 1,
          },
        },
      ],
      total: [{ $count: "count" }],
    },
  });
  const [result = { items: [], total: [] }] = await Application.aggregate(pipeline);
  const items = result.items;
  const total = result.total[0]?.count ?? 0;
  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

/** Returns whether a stored external resume destination is a valid HTTPS URL. */
export function isSafeExternalResumeUrl(value) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export async function getApplication(applicationId) {
  const application = await Application.findById(applicationId).populate("applicant").populate("job").lean();
  if (!application) throw new NotFoundError("Application");
  return {
    ...application,
    resumeAvailable: application.resume?.storageType === "external"
      ? isSafeExternalResumeUrl(application.resume.externalUrl)
      : Boolean(getLocalResumeFile(application)),
  };
}

/**
 * Validates the new key against the application's own job pipeline before appending history.
 * Backward movement is allowed so administrators can correct mistakes.
 */
export async function changeApplicationStage(applicationId, stageKey) {
  const application = await Application.findById(applicationId);
  if (!application) throw new NotFoundError("Application");
  const job = await Job.findById(application.job);
  if (!job) throw new NotFoundError("Job");
  if (!job.stages.some((stage) => stage.key === stageKey)) {
    throw new AppError(400, "INVALID_STAGE", "The stage is not valid for this application's job pipeline");
  }
  if (application.currentStage === stageKey) {
    throw new AppError(409, "STAGE_UNCHANGED", "The application is already in that stage");
  }

  const previousStage = application.currentStage;
  const updated = await Application.findOneAndUpdate(
    { _id: applicationId, currentStage: previousStage },
    {
      $set: { currentStage: stageKey },
      $push: {
        stageHistory: {
          previousStage,
          newStage: stageKey,
          changedBy: environment.adminName,
          timestamp: new Date(),
        },
      },
    },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) {
    throw new AppError(409, "STAGE_CHANGED_CONCURRENTLY", "The application stage changed; refresh and try again");
  }
  return getApplication(applicationId);
}

/** Resolves local resume files only within the server-configured upload directory. */
export function getLocalResumeFile(application) {
  if (
    !application.resume
    || application.resume.storageType !== "local"
    || !application.resume.storedFilename
  ) {
    return null;
  }
  const uploadDirectory = environment.uploadDirectory;
  const resolvedPath = path.resolve(uploadDirectory, application.resume.storedFilename);
  if (path.dirname(resolvedPath) !== uploadDirectory || !fs.existsSync(resolvedPath)) return null;
  return resolvedPath;
}

/**
 * Replaces the resume for one application and removes its previous local file after saving.
 * The uploaded file is deleted if the application is missing or persistence fails.
 */
export async function saveApplicationResume(applicationId, file) {
  if (!file) throw new AppError(400, "RESUME_REQUIRED", "Choose a resume file to upload");
  const application = await Application.findById(applicationId);
  if (!application) {
    await removeUploadedFile(file.path);
    throw new NotFoundError("Application");
  }

  const previousFile = application.resume?.storageType === "local"
    ? getLocalResumeFile(application)
    : null;
  application.resume = {
    storageType: "local",
    originalFilename: path.basename(file.originalname.replace(/\\/g, "/")),
    storedFilename: file.filename,
    mimeType: file.mimetype,
    fileSize: file.size,
  };

  try {
    await application.save();
  } catch (error) {
    await removeUploadedFile(file.path);
    throw error;
  }

  if (previousFile && previousFile !== file.path) {
    await removeUploadedFile(previousFile);
  }

  return getApplication(applicationId);
}
