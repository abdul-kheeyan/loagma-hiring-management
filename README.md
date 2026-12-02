# Loagma Applicant Tracking System

## Overview

Loagma ATS is a local MERN-stack administrative dashboard for reviewing public careers applications. It provides database-backed hiring metrics, server-side application search and pagination, configurable job pipelines, applicant detail views, private notes, resume access, and stage-change history.

The public careers form is not rebuilt. The system is focused on the internal hiring-team workflow described by the assignment.

## Main features

- Dashboard statistics calculated from MongoDB
- Applicant search across name, email, and phone
- Filtering by job, stage, and application date
- Newest/oldest sorting and bounded server-side pagination
- Job-specific hiring stage pipelines
- Backward and forward stage changes with API append-only stage history
- External Google Docs/resume URL support
- Restricted local resume upload/replacement and safe resume download
- Private notes and a combined stage/note activity timeline
- Loading, empty, error, and missing-resume states

## Technology stack

- Frontend: React, JavaScript ES modules, JSX, Vite, Tailwind CSS, React Router, React Hook Form, Zod, Lucide React
- Backend: Node.js, Express.js ES modules, MongoDB, Mongoose, Zod, Multer
- No TypeScript or TSX files are used

## Architecture

The frontend is organized into reusable components, layouts, pages, hooks, services, and utilities. The backend uses feature separation with `models`, `controllers`, `services`, `routes`, `middleware`, `config`, `utils`, and scripts.

## Database relationships

- `Applicant` stores normalized candidate identity.
- `Job` stores a title and an ordered job-owned stage pipeline.
- `Application` references one `Applicant` and one `Job`, and stores resume metadata, cover letter, additional answers, current stage, and stage history.
- `ApplicationNote` references one `Application` and stores private author/content data.

One applicant can have multiple applications. An applicant-job pair is not unique, allowing candidates to reapply.

Important indexes include normalized unique applicant email, applicant/job application lookup, application date sorting, job/stage/date sorting, and note application/date sorting.

## Engineering decisions

- Stable stage keys are used for transitions; stage display names are presentation data.
- Each job stage stores a category used for dashboard metrics across different pipelines.
- "New applications" is an application count; other stage summary cards count distinct normalized applicants.
- Stage changes are validated against the selected application's job pipeline on the backend.
- Search text is escaped before regex use.
- List endpoints enforce a maximum page size of 100.
- Local resumes use random server filenames inside a configured directory.
- The hardcoded `Loagma Hiring Team` identity is intentional because authentication is excluded.
- Zod validates API bodies and query inputs; centralized middleware produces structured errors.

## Installation

Requirements: Node.js 20.19+ (20.x) or 22.12+ and MongoDB running locally or available through a connection URI.

```powershell
# Run from the cloned project root.
cd .\server
npm install
copy ..\.env.example ..\.env

cd ..\client
npm install
```

Update `.env` with a local MongoDB URI or MongoDB Atlas connection string and the frontend CORS origin. For Atlas, create a database user under **Security → Database Access** (separate from the Atlas website account), grant it read/write access to the selected database, ensure the cluster is active, and allow your current IP under **Network Access**.

```env
PORT=5000
MONGODB_URI=mongodb+srv://<database-user>:<url-encoded-password>@<cluster-host>/loagma_ats?retryWrites=true&w=majority&authSource=admin
CORS_ORIGINS=http://localhost:5173
ADMIN_NAME=Loagma Hiring Team
UPLOAD_DIRECTORY=uploads/resumes
```

For a local MongoDB instance, use `mongodb://127.0.0.1:27017/loagma_ats`. URL-encode special characters in Atlas passwords. Never commit `.env`; `.gitignore` excludes it. The backend loads the project-root `.env` regardless of its start directory.

## Seed data

The seed is idempotent and uses only synthetic applicants and jobs.

```powershell
cd .\server
npm run seed
```

It creates a Founding Engineer and Account Executive pipeline, six synthetic applicants, seven applications in varied stages (including one applicant with applications for two jobs), cover-letter variations, external resume URL examples, notes, and stage history. It records local-resume metadata but does not bundle candidate files; those entries show the missing-file state until an admin uploads a resume.

## Running locally

Start MongoDB, then run backend and frontend in separate terminals:

```powershell
cd .\server
npm run dev
```

```powershell
cd .\client
npm run dev
```

Open `http://localhost:5173`.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard/stats` | Database-derived summary values |
| GET | `/api/jobs` | Active jobs and pipelines |
| GET | `/api/jobs/:id` | One job |
| GET | `/api/applications` | Filtered, sorted, paginated applications |
| GET | `/api/applications/:id` | Applicant and application detail |
| GET | `/api/applications/:id/resume` | Local download or external resume redirect |
| POST | `/api/applications/:id/resume` | Upload or replace one PDF, DOC, or DOCX resume (10 MB maximum; multipart field `resume`) |
| PATCH | `/api/applications/:id/stage` | Validated stage transition |
| GET | `/api/applications/:id/notes` | Private application notes |
| POST | `/api/applications/:id/notes` | Add a private note |
| GET | `/api/applications/:id/timeline` | Combined chronology |

Application list query parameters:

`search`, `jobId`, `stage`, `startDate`, `endDate`, `page`, `limit`, `sort`

## Verification commands

```powershell
cd .\client
npm run build

cd ..\server
npm run seed
npm start
```

## Known limitations

- No authentication or authorization is implemented. The API binds to `127.0.0.1` for local demonstration only; do not expose it to a LAN or public network.
- No public application submission form is implemented.
- No public application ingestion endpoint is implemented; applicants currently arrive through seeded data or a future integration.
- Resume files are stored on local disk and are not suitable for stateless cloud deployments.
- External resume URLs are not continuously availability-checked.
- No real email sending is included.
- The demo seed intentionally uses synthetic information.

## Future improvements

- Add authentication and role-based permissions
- Move resume storage to object storage
- Add public application submission and file upload ingestion
- Add automated application tests and CI
- Add application tags and saved filters
