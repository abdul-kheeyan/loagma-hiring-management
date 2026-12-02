// Composes Express middleware and feature routes.
import express from "express";
import cors from "cors";
import { environment } from "./config/environment.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { dashboardRoutes } from "./routes/dashboardRoutes.js";
import { jobRoutes } from "./routes/jobRoutes.js";
import { applicationRoutes } from "./routes/applicationRoutes.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: environment.corsOrigins }));
  app.use(express.json({ limit: "1mb" }));
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/jobs", jobRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
