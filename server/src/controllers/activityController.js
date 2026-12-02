// HTTP adapter for combined application activity timelines.
import { getApplicationTimeline } from "../services/activityService.js";

export async function getTimelineController(request, response) {
  response.json({ success: true, data: await getApplicationTimeline(request.params.id) });
}
