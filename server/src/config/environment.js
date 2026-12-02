// Loads the project-root environment file consistently regardless of the launch directory.
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../");
const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: path.join(projectRoot, ".env") });

const uploadDirectory = process.env.UPLOAD_DIRECTORY ?? "uploads/resumes";

export const environment = {
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/loagma_ats",
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  adminName: process.env.ADMIN_NAME ?? "Loagma Hiring Team",
  uploadDirectory: path.isAbsolute(uploadDirectory)
    ? uploadDirectory
    : path.resolve(serverRoot, uploadDirectory),
};
