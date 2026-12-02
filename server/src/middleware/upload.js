// Restricts resume uploads to PDF/DOC/DOCX and server-generated filenames.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { environment } from "../config/environment.js";
import { AppError } from "../utils/errors.js";

const uploadDirectory = environment.uploadDirectory;
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const allowedExtensions = new Set([".pdf", ".doc", ".docx"]);

export const resumeUpload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, uploadDirectory),
    filename: (_request, file, callback) => {
      const originalName = path.basename(file.originalname.replace(/\\/g, "/"));
      callback(null, `${crypto.randomUUID()}${path.extname(originalName).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
      callback(new AppError(400, "INVALID_RESUME_TYPE", "Resume must be a PDF, DOC, or DOCX file"));
      return;
    }
    callback(null, true);
  },
});

/** Checks file signatures after Multer writes the upload; client MIME values are untrusted. */
export async function verifyResumeFile(request, _response, next) {
  if (!request.file) {
    next(new AppError(400, "RESUME_REQUIRED", "Choose a resume file to upload"));
    return;
  }

  let handle;
  try {
    handle = await fs.promises.open(request.file.path, "r");
    const signature = Buffer.alloc(8);
    await handle.read(signature, 0, signature.length, 0);
    const extension = path.extname(request.file.originalname).toLowerCase();
    const validSignature = extension === ".pdf"
      ? signature.subarray(0, 5).toString() === "%PDF-"
      : extension === ".doc"
        ? signature.subarray(0, 8).toString("hex") === "d0cf11e0a1b11ae1"
        : extension === ".docx" && signature.subarray(0, 4).toString("hex") === "504b0304";
    if (!validSignature) {
      await fs.promises.unlink(request.file.path);
      next(new AppError(400, "INVALID_RESUME_CONTENT", "The uploaded file content does not match its resume type"));
      return;
    }
    next();
  } catch (error) {
    next(error);
  } finally {
    await handle?.close();
  }
}
