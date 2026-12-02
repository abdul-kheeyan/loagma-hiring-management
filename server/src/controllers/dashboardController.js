// HTTP adapter for dashboard statistics.
import { getDashboardStats } from "../services/dashboardService.js";

export async function getDashboardStatsController(_request, response) {
  response.json({ success: true, data: await getDashboardStats() });
}
