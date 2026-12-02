// Calculates summary cards from database records.
import { Application, Applicant, Job } from "../models/index.js";

export async function getDashboardStats() {
  const [groupedStats, totalApplicants] = await Promise.all([
    Application.aggregate([
      {
        $lookup: {
          from: Job.collection.name,
          localField: "job",
          foreignField: "_id",
          as: "job",
        },
      },
      { $unwind: "$job" },
      {
        $set: {
          currentStageDefinition: {
            $arrayElemAt: [
              {
                $filter: {
                  input: "$job.stages",
                  as: "stage",
                  cond: { $eq: ["$$stage.key", "$currentStage"] },
                },
              },
              0,
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          totalApplications: { $sum: 1 },
          newApplications: {
            $sum: {
              $cond: [
                { $eq: ["$currentStageDefinition.category", "new"] },
                1,
                0,
              ],
            },
          },
          shortlistedApplicantIds: {
            $addToSet: {
              $cond: [
                { $eq: ["$currentStageDefinition.category", "shortlisted"] },
                "$applicant",
                null,
              ],
            },
          },
          interviewApplicantIds: {
            $addToSet: {
              $cond: [
                { $eq: ["$currentStageDefinition.category", "interview"] },
                "$applicant",
                null,
              ],
            },
          },
          rejectedApplicantIds: {
            $addToSet: {
              $cond: [
                { $eq: ["$currentStageDefinition.category", "rejected"] },
                "$applicant",
                null,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalApplications: 1,
          newApplications: 1,
          shortlistedCandidates: {
            $size: { $setDifference: ["$shortlistedApplicantIds", [null]] },
          },
          interviewCandidates: {
            $size: { $setDifference: ["$interviewApplicantIds", [null]] },
          },
          rejectedCandidates: {
            $size: { $setDifference: ["$rejectedApplicantIds", [null]] },
          },
        },
      },
    ]),
    Applicant.countDocuments(),
  ]);
  const stats = groupedStats[0] ?? {
    totalApplications: 0,
    newApplications: 0,
    shortlistedCandidates: 0,
    interviewCandidates: 0,
    rejectedCandidates: 0,
  };
  return { ...stats, totalApplicants };
}
