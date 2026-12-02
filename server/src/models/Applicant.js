// Normalizes applicant identity so repeat applications do not duplicate candidate data.
import mongoose from "mongoose";

const applicantSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  normalizedEmail: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  currentCity: { type: String, trim: true },
  yearsOfExperience: { type: Number, min: 0 },
  linkedinUrl: { type: String, trim: true },
}, { timestamps: true });

applicantSchema.index({ normalizedEmail: 1 }, { unique: true });

applicantSchema.pre("validate", function normalizeApplicantEmail() {
  if (this.email) {
    // Keep the lookup key consistent with the stored email address.
    this.email = this.email.trim().toLowerCase();
    this.normalizedEmail = this.email;
  }
});

export const Applicant = mongoose.models.Applicant
  ?? mongoose.model("Applicant", applicantSchema);
