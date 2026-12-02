// Seeds synthetic jobs, applicants, applications, notes, and history repeatedly without duplication.
import mongoose from "mongoose";
import { connectDatabase } from "../config/database.js";
import { Applicant, Application, ApplicationNote, Job } from "../models/index.js";

const softwareStages = [
  {
    key: "new",
    name: "New",
    order: 1,
    category: "new",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "screening",
    name: "Screening",
    order: 2,
    category: "shortlisted",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "technical_interview",
    name: "Technical Interview",
    order: 3,
    category: "interview",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "final_interview",
    name: "Final Interview",
    order: 4,
    category: "interview",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "offer",
    name: "Offer",
    order: 5,
    category: "other",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "hired",
    name: "Hired",
    order: 6,
    category: "other",
    isTerminal: true,
    isRejection: false,
  },
  {
    key: "rejected",
    name: "Rejected",
    order: 7,
    category: "rejected",
    isTerminal: true,
    isRejection: true,
  },
];

const salesStages = [
  {
    key: "new",
    name: "New Lead",
    order: 1,
    category: "new",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "qualification",
    name: "Qualification",
    order: 2,
    category: "shortlisted",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "sales_call",
    name: "Sales Call",
    order: 3,
    category: "interview",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "proposal",
    name: "Proposal",
    order: 4,
    category: "other",
    isTerminal: false,
    isRejection: false,
  },
  {
    key: "closed_won",
    name: "Closed Won",
    order: 5,
    category: "other",
    isTerminal: true,
    isRejection: false,
  },
  {
    key: "closed_lost",
    name: "Closed Lost",
    order: 6,
    category: "rejected",
    isTerminal: true,
    isRejection: true,
  },
];

const applicantSeeds = [
  [
    "Aarav Sharma",
    "aarav.sharma@example.com",
    "+91 90000 00001",
    "Bengaluru",
    5,
  ],
  [
    "Meera Kapoor",
    "meera.kapoor@example.com",
    "+91 90000 00002",
    "Mumbai",
    4,
  ],
  [
    "Ishaan Verma",
    "ishaan.verma@example.com",
    "+91 90000 00003",
    "Pune",
    7,
  ],
  [
    "Ananya Iyer",
    "ananya.iyer@example.com",
    "+91 90000 00004",
    "Chennai",
    3,
  ],
  [
    "Kabir Singh",
    "kabir.singh@example.com",
    "+91 90000 00005",
    "Delhi",
    6,
  ],
  [
    "Rhea Nair",
    "rhea.nair@example.com",
    "+91 90000 00006",
    "Hyderabad",
    2,
  ],
];

async function seed() {
  await connectDatabase();

  // Upserts make jobs and applicants reusable when this seed runs again.
  const foundingEngineer = await Job.findOneAndUpdate(
    { title: "Founding Engineer" },
    {
      title: "Founding Engineer",
      department: "Engineering",
      location: "Remote - India",
      description: "Own product engineering from architecture through delivery. Build "
        + "customer-facing React experiences and Node.js services, shape APIs and "
        + "MongoDB models, and establish quality and observability practices with "
        + "the founding team.",
      stages: softwareStages,
      isActive: true,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  const accountExecutive = await Job.findOneAndUpdate(
    { title: "Account Executive" },
    {
      title: "Account Executive",
      department: "Sales",
      location: "Bengaluru",
      description: "Own customer relationships.",
      stages: salesStages,
      isActive: true,
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  const applicants = [];
  for (const [fullName, email, phone, currentCity, yearsOfExperience] of applicantSeeds) {
    const normalizedEmail = email.toLowerCase();
    applicants.push(
      await Applicant.findOneAndUpdate(
        { normalizedEmail },
        {
          fullName,
          email,
          normalizedEmail,
          phone,
          currentCity,
          yearsOfExperience,
          linkedinUrl: `https://linkedin.com/in/${normalizedEmail.split("@")[0]}`,
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
      ),
    );
  }

  const applications = [
    [
      0,
      foundingEngineer,
      "new",
      "I enjoy building reliable product systems.",
    ],
    [
      1,
      foundingEngineer,
      "technical_interview",
      "My work focuses on React and Node.js APIs.",
    ],
    [2, foundingEngineer, "offer", ""],
    [3, foundingEngineer, "rejected", "I am excited by Loagma's mission."],
    [
      4,
      accountExecutive,
      "qualification",
      "I have built strong customer relationships in SaaS.",
    ],
    [5, accountExecutive, "sales_call", ""],
    [
      0,
      accountExecutive,
      "new",
      "I am also interested in Loagma's customer-facing work.",
    ],
  ];

  for (let index = 0; index < applications.length; index += 1) {
    const [applicantIndex, job, stage, coverLetter] = applications[index];
    const existing = await Application.findOne({
      applicant: applicants[applicantIndex]._id,
      job: job._id,
    });
    if (existing) continue;

    const application = await Application.create({
      applicant: applicants[applicantIndex]._id,
      job: job._id,
      resume: index % 2 === 0
        ? {
          storageType: "external",
          externalUrl: "https://docs.google.com/document/d/example-resume",
          originalFilename: "resume.pdf",
        }
        : {
          storageType: "local",
          storedFilename: "seed-resume.pdf",
          originalFilename: "resume.pdf",
          mimeType: "application/pdf",
          fileSize: 245760,
        },
      coverLetter: coverLetter || undefined,
      additionalAnswers: {
        currentCity: applicantSeeds[applicantIndex][3],
        projects: "Synthetic portfolio project",
      },
      currentStage: stage,
      stageHistory: stage === "new" || stage === "qualification"
        ? []
        : [
          {
            previousStage: job.title === "Founding Engineer" ? "screening" : "new",
            newStage: stage,
            changedBy: "Loagma Hiring Team",
            timestamp: new Date(
              Date.now() - (applications.length - index) * 86400000,
            ),
          },
        ],
      appliedAt: new Date(Date.now() - index * 86400000),
    });

    await ApplicationNote.create([
      {
        application: application._id,
        author: "Loagma Hiring Team",
        content: "Strong fundamentals and clear written communication.",
      },
      {
        application: application._id,
        author: "Loagma Hiring Team",
        content: "Follow up and document the next interview step.",
      },
    ]);
  }

  console.log("Seed completed successfully");
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seed failed", error);
  await mongoose.disconnect();
  process.exit(1);
});
