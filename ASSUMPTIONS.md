# LOAGMA ATS — Assumptions

This document records the engineering decisions made while implementing the project. It will be updated as later phases introduce or constrain behavior.

## Technology and implementation
- The implementation uses pure MERN JavaScript: React JSX on the frontend and ES-module JavaScript on Node.js/Express/Mongoose/MongoDB.
- No TypeScript, TSX, TypeScript interfaces, `.ts` configuration, or TypeScript dependencies are used.

## Project scope and interpretation
- The take-home description is canonical. The public careers page discrepancy is limited to optional applicant answers and resume URL support; no public application form is built.
- The system is a local-demo administrative dashboard with one hardcoded admin identity (`Loagma Hiring Team`) and no authentication. The backend binds to `127.0.0.1`; it must not be exposed to a LAN or public network.
- Authentication, email sending, payments, AI features, and deployment infrastructure are deliberately excluded.

## Applicant and application relationships
- A candidate is normalized in a separate `Applicant` document by a trimmed, lower-cased email address stored in `normalizedEmail`.
- One applicant may have multiple applications. Applications reference applicants and jobs, and the application-to-job pair is intentionally not unique to allow reapplication.
- The model normalizes email before validation and enforces a unique index on `normalizedEmail`. This repository does not implement a public application-ingestion endpoint, so applicant upsert/reapplication behavior belongs to a future ingestion integration; the synthetic seed uses an upsert to demonstrate identity reuse.

## Hiring pipelines
- Each job owns an ordered `stages[]` array. Display names are presentation data; every transition uses a stable stage key.
- Stage keys and order values are unique within a job pipeline. Each stage also has a database-stored category (`new`, `shortlisted`, `interview`, `rejected`, or `other`) used by dashboard metrics.
- Backend validation permits only keys that exist in the relevant job pipeline.
- Moving backward is allowed to correct mistakes. Rejected is represented as a pipeline stage and does not replace stage history.
- Applications start in the first pipeline stage unless seed or explicitly supported ingestion logic provides a different valid stage.

## Resume and cover letter handling
- Resume files are stored locally under `server/uploads/resumes`. Filenames are generated on the server and are never derived from uploaded filenames.
- Allowed resume types are PDF, DOC, and DOCX. The 10 MB limit applies to one uploaded file.
- External resume URLs must use HTTPS and are stored separately from local file metadata.
- Missing resumes and cover letters are valid states and are rendered with clear unavailable states.
- Synthetic seed data includes local-resume metadata without bundling applicant files, so those entries exercise the missing-file state until a resume is uploaded. Example external URLs are not availability-checked.

## Stage history and notes
- Every stage change through the API appends a history entry containing previous key, new key, admin identity, and UTC timestamp. The API does not expose history editing.
- Timeline events combine application stage history and private notes in chronological order.
- Notes belong to an application, use the hardcoded admin author, and are never included in a public applicant-facing interface.

## Query behavior
- List pagination defaults to 20 applications per page with a maximum of 100.
- Search is trimmed and matched, case-insensitively, across applicant name, email, and phone.
- Regular expressions are escaped before use. Applicant search is performed with a MongoDB lookup and facet so matching applicant IDs are not materialized into an unbounded `$in` list.
- Date filters are inclusive UTC ranges. The end date is normalized to the end of the requested UTC day.
- Sorting supports only newest or oldest application date values.
- Dashboard stage counts use each job stage's stored category, rather than assuming every job shares the same stage keys.
- "New applications" counts application records; shortlisted, interview, and rejected cards count distinct applicant identities in those categories so repeat applications are not double-counted as people.

## Time and storage
- MongoDB timestamps are stored in UTC. API values use ISO 8601 strings.
- Synthetic seed data uses fixed, synthetic identity values and is safe to rerun.
- Seed data reuses one synthetic applicant across two different jobs to demonstrate normalized identity and one-to-many applications.
- Local resume storage is an implementation choice for this assignment; no object storage or cloud deployment is implied.
- An administrator may upload or replace a resume for an existing application. Uploads are limited to one PDF, DOC, or DOCX file up to 10 MB.
- External resume links must use HTTPS. External URL availability is not checked in advance.

## Validation and security
- Zod validates all request bodies and relevant route/query parameters.
- The API returns structured error responses and does not expose internal stack traces.
- CORS is environment-configured. Authentication is intentionally omitted and must not be described as production-secure identity control.

## Live form discrepancy
- The live careers page may collect city, experience, LinkedIn, projects, a hardest-production-problem answer, and hiring rationale. The canonical take-home fields and scope do not require rendering a public form.
- Optional `additionalAnswers` captures these extra fields when supplied to the internal data model.
- Resume URLs and local uploads are both supported; a live Google Docs URL is treated as an external resume.

## Known implementation limitations
- No real authentication or authorization; the hardcoded admin can perform all actions.
- No public application submission endpoint is implemented in the first scope.
- No real email notifications or external resume availability verification are included.
- Local files are not replicated or durable across stateless deployments.
- MongoDB Atlas connectivity depends on the developer's database-user credentials, database role, cluster status, and network access configuration. Credentials must remain in the ignored local `.env`, not in source control.
