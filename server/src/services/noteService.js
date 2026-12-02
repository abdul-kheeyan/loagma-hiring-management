// Handles private application notes and application existence checks.
import { Application, ApplicationNote } from "../models/index.js";
import { environment } from "../config/environment.js";
import { NotFoundError } from "../utils/errors.js";

export async function listNotes(applicationId) {
  if (!(await Application.exists({ _id: applicationId }))) throw new NotFoundError("Application");
  return ApplicationNote.find({ application: applicationId }).sort({ createdAt: 1 }).lean();
}

export async function createNote(applicationId, content) {
  if (!(await Application.exists({ _id: applicationId }))) throw new NotFoundError("Application");
  return ApplicationNote.create({ application: applicationId, author: environment.adminName, content });
}
