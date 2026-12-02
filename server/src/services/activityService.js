// Builds the combined chronological timeline from stage history and private notes.
import { Application, ApplicationNote } from "../models/index.js";
import { NotFoundError } from "../utils/errors.js";

export async function getApplicationTimeline(applicationId) {
  const application = await Application.findById(applicationId)
    .select("stageHistory job")
    .populate("job", "stages")
    .lean();
  if (!application) throw new NotFoundError("Application");

  const notes = await ApplicationNote.find({ application: applicationId }).lean();
  const stageName = (key) => (
    application.job?.stages.find((stage) => stage.key === key)?.name ?? key
  );

  // Convert both record types into a shared shape before sorting them together.
  const stageEvents = application.stageHistory.map((history, index) => ({
    id: String(history._id ?? `${history.timestamp.toISOString()}-${history.newStage}-${index}`),
    type: "stage_change",
    timestamp: history.timestamp,
    previousStage: history.previousStage,
    newStage: history.newStage,
    previousStageName: stageName(history.previousStage),
    newStageName: stageName(history.newStage),
    author: history.changedBy,
  }));

  const noteEvents = notes.map((note) => ({
    id: String(note._id),
    type: "note",
    timestamp: note.createdAt,
    content: note.content,
    author: note.author,
  }));

  return [...stageEvents, ...noteEvents].sort(
    (first, second) => new Date(first.timestamp) - new Date(second.timestamp),
  );
}
