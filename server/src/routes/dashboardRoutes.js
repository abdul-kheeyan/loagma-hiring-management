// Dashboard REST routes.
import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { getDashboardStatsController } from "../controllers/dashboardController.js";

export const dashboardRoutes = Router();
dashboardRoutes.get("/stats", asyncHandler(getDashboardStatsController));
