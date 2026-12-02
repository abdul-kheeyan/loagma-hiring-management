// Stores job-specific pipelines instead of assuming stages are shared across jobs.
import mongoose from "mongoose";

const stageSchema = new mongoose.Schema({
  key: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  order: { type: Number, required: true, min: 0 },
  category: {
    type: String,
    enum: ["new", "shortlisted", "interview", "rejected", "other"],
    required: true,
    default: "other",
  },
  isTerminal: { type: Boolean, required: true, default: false },
  isRejection: { type: Boolean, required: true, default: false },
}, { _id: false });

const jobSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  department: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  stages: {
    type: [stageSchema],
    required: true,
    validate: [
      {
        validator: (stages) => stages.length > 0,
        message: "A job must have a hiring pipeline",
      },
      {
        validator: (stages) => (
          new Set(stages.map((stage) => stage.key)).size === stages.length
        ),
        message: "Hiring stage keys must be unique within a job",
      },
      {
        validator: (stages) => (
          new Set(stages.map((stage) => stage.order)).size === stages.length
        ),
        message: "Hiring stage order values must be unique within a job",
      },
    ],
  },
  isActive: { type: Boolean, required: true, default: true },
}, { timestamps: true });

jobSchema.index({ isActive: 1, title: 1 });

export const Job = mongoose.models.Job ?? mongoose.model("Job", jobSchema);
