// Provides read-only job operations.
import { Job } from "../models/index.js";
import { NotFoundError } from "../utils/errors.js";

export async function listJobs() {
  return Job.find({ isActive: true }).sort({ title: 1 }).select("_id title department location stages").lean();
}

export async function getJob(jobId) {
  const job = await Job.findById(jobId).lean();
  if (!job) throw new NotFoundError("Job");
  return job;
}
