// Relates applicants to jobs and records stage history and resume metadata.
import mongoose from "mongoose";

const resumeSchema = new mongoose.Schema({
  storageType: { type: String, enum: ["local", "external"], required: true },
  originalFilename: { type: String, trim: true },
  storedFilename: { type: String, trim: true },
  externalUrl: {
    type: String,
    trim: true,
    validate: {
      validator: (value) => !value || /^https:\/\/[^\s]+$/i.test(value),
      message: "External resume URLs must use HTTPS",
    },
  },
  mimeType: { type: String, trim: true },
  fileSize: { type: Number, min: 0 },
}, { _id: false });

// Each storage type requires the matching file path or external URL.
resumeSchema.pre("validate", function validateResumeStorage() {
  if (this.storageType === "local" && !this.storedFilename) {
    this.invalidate("storedFilename", "Local resumes require a stored filename");
  }
  if (this.storageType === "external" && !this.externalUrl) {
    this.invalidate("externalUrl", "External resumes require a URL");
  }
});

const stageHistorySchema = new mongoose.Schema({
  previousStage: { type: String, required: true },
  newStage: { type: String, required: true },
  changedBy: { type: String, required: true },
  timestamp: { type: Date, required: true, default: Date.now },
});

const applicationSchema = new mongoose.Schema({
  applicant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Applicant",
    required: true,
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Job",
    required: true,
  },
  resume: resumeSchema,
  coverLetter: { type: String, trim: true },
  additionalAnswers: { type: mongoose.Schema.Types.Mixed },
  currentStage: { type: String, required: true },
  stageHistory: { type: [stageHistorySchema], required: true, default: [] },
  appliedAt: { type: Date, required: true, default: Date.now },
}, { timestamps: true });

applicationSchema.index({ applicant: 1, job: 1 });
applicationSchema.index({ job: 1, currentStage: 1, appliedAt: -1 });
applicationSchema.index({ appliedAt: -1 });
applicationSchema.index({ currentStage: 1, appliedAt: -1 });

export const Application = mongoose.models.Application
  ?? mongoose.model("Application", applicationSchema);
