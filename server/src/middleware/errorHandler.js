// Converts operational and unexpected errors into safe structured responses.
import mongoose from "mongoose";
import multer from "multer";
import { AppError } from "../utils/errors.js";

export function errorHandler(error, _request, response, _next) {
  if (error instanceof mongoose.Error.CastError) {
    response.status(400).json({
      success: false,
      error: { code: "INVALID_ID", message: "Invalid MongoDB identifier" },
    });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.fromEntries(
      Object.entries(error.errors).map(([field, validationError]) => [field, validationError.message]),
    );
    response.status(400).json({
      success: false,
      error: {
        code: "DATABASE_VALIDATION_ERROR",
        message: "The submitted data is invalid",
        details,
      },
    });
    return;
  }

  if (error.code === 11000) {
    response.status(409).json({
      success: false,
      error: {
        code: "DUPLICATE_RECORD",
        message: "A record with these details already exists",
      },
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      success: false,
      error: { code: error.code, message: error.message, details: error.details },
    });
    return;
  }

  if (error instanceof multer.MulterError) {
    const statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    response.status(statusCode).json({
      success: false,
      error: {
        code: error.code === "LIMIT_FILE_SIZE" ? "FILE_TOO_LARGE" : "UPLOAD_ERROR",
        message: error.message,
      },
    });
    return;
  }

  if (error instanceof SyntaxError && "body" in error) {
    response.status(400).json({
      success: false,
      error: { code: "INVALID_JSON", message: "Request body must be valid JSON" },
    });
    return;
  }

  console.error(error);
  response.status(500).json({
    success: false,
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
  });
}
