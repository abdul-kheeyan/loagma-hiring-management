// Stores private notes attached only to applications.
import mongoose from "mongoose";

const applicationNoteSchema = new mongoose.Schema({
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Application",
    required: true,
  },
  author: { type: String, required: true, trim: true },
  content: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 5000,
  },
}, { timestamps: true });

applicationNoteSchema.index({ application: 1, createdAt: -1 });

export const ApplicationNote = mongoose.models.ApplicationNote
  ?? mongoose.model("ApplicationNote", applicationNoteSchema);
