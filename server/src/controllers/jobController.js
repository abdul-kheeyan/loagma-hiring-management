// HTTP adapter for read-only job operations.
import { getJob, listJobs } from "../services/jobService.js";

export async function listJobsController(_request, response) {
  response.json({ success: true, data: await listJobs() });
}

export async function getJobController(request, response) {
  response.json({ success: true, data: await getJob(request.params.id) });
}
