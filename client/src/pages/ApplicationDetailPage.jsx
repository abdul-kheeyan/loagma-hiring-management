import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  History,
  StickyNote,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { LoadingState } from '../components/LoadingState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';

const noteContentSchema = z
  .string()
  .trim()
  .min(1, 'A note is required')
  .max(5000, 'Maximum 5000 characters');

// Load the application, notes, and timeline together for one consistent page view.
async function fetchApplicationView(applicationId) {
  const [application, notes, timeline] = await Promise.all([
    apiRequest(`/applications/${applicationId}`),
    apiRequest(`/applications/${applicationId}/notes`),
    apiRequest(`/applications/${applicationId}/timeline`),
  ]);
  return { application, notes, timeline };
}

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const [view, setView] = useState({
    id: null,
    application: null,
    notes: [],
    timeline: [],
    error: '',
  });
  const [savingStage, setSavingStage] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { content: '' } });

  async function load() {
    setView({ id, application: null, notes: [], timeline: [], error: '' });

    try {
      setView({ id, ...(await fetchApplicationView(id)), error: '' });
    } catch (failure) {
      setView({ id, application: null, notes: [], timeline: [], error: failure.message });
    }
  }

  useEffect(() => {
    let active = true;

    fetchApplicationView(id)
      .then((result) => {
        if (active) setView({ id, ...result, error: '' });
      })
      .catch((failure) => {
        if (active) {
          setView({
            id,
            application: null,
            notes: [],
            timeline: [],
            error: failure.message,
          });
        }
      });

    // Ignore this request's response if the page unmounts or the application changes.
    return () => { active = false; };
  }, [id]);

  // Avoid briefly showing the previous applicant while the next one is loading.
  const currentView = view.id === id ? view : null;
  const application = currentView?.application ?? null;
  const notes = currentView?.notes ?? [];
  const timeline = currentView?.timeline ?? [];
  const error = currentView?.error ?? '';

  async function changeStage(event) {
    const stage = event.target.value;
    if (!stage) return;

    setSavingStage(true);

    try {
      await apiRequest(`/applications/${id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage }),
      });
      await load();
    } catch (failure) {
      setView((current) => ({ ...current, id, error: failure.message }));
    } finally {
      setSavingStage(false);
    }
  }

  async function addNote(values) {
    try {
      await apiRequest(`/applications/${id}/notes`, {
        method: 'POST',
        body: JSON.stringify(values),
      });
      reset();
      await load();
    } catch (failure) {
      setView((current) => ({ ...current, id, error: failure.message }));
    }
  }

  async function uploadResume(event) {
    event.preventDefault();

    if (!resumeFile) {
      setView((current) => ({ ...current, id, error: 'Choose a PDF, DOC, or DOCX resume first.' }));
      return;
    }

    const formData = new FormData();
    formData.append('resume', resumeFile);
    setUploadingResume(true);

    try {
      // FormData lets the browser set the multipart content type and boundary.
      await apiRequest(`/applications/${id}/resume`, { method: 'POST', body: formData });
      setResumeFile(null);
      await load();
    } catch (failure) {
      setView((current) => ({ ...current, id, error: failure.message }));
    } finally {
      setUploadingResume(false);
    }
  }

  if (error) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!application) {
    return <LoadingState label="Loading applicant..." />;
  }

  const resumeUrl = application.resume?.storageType === 'external'
    ? application.resume.externalUrl
    : `/api/applications/${id}/resume`;
  const jobStages = application.job?.stages ?? [];

  return (
    <div>
      <Link
        to="/applications"
        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={16} />
        All applications
      </Link>

      <div className="mt-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {application.applicant?.fullName ?? 'Applicant unavailable'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {application.applicant?.email ?? 'No email'} · {application.applicant?.phone ?? 'No phone'}
          </p>
        </div>

        <label className="text-sm font-medium text-gray-600">
          Current stage
          <select
            value={application.currentStage}
            onChange={changeStage}
            disabled={savingStage}
            className={[
              'ml-3 rounded-lg border border-gray-200 bg-white px-3 py-2',
              'text-sm outline-none focus:border-emerald-700',
            ].join(' ')}
          >
            {jobStages.map((stage) => (
              <option key={stage.key} value={stage.key}>
                {stage.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-bold text-gray-900">Application</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-gray-500">Job</dt>
                <dd className="mt-1 font-semibold text-gray-900">
                  {application.job?.title ?? 'Job unavailable'}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Applied</dt>
                <dd className="mt-1 font-semibold text-gray-900">
                  {new Date(application.appliedAt).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Location</dt>
                <dd className="mt-1 text-gray-700">
                  {application.applicant?.currentCity || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500">Experience</dt>
                <dd className="mt-1 text-gray-700">
                  {typeof application.applicant?.yearsOfExperience === 'number'
                    ? `${application.applicant.yearsOfExperience} years`
                    : 'Not provided'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-bold text-gray-900">Resume</h2>
            {application.resume && application.resumeAvailable ? (
              <div className="mt-4 flex items-center justify-between rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <FileText size={20} className="text-emerald-700" />
                  <div>
                    <p className="text-sm font-semibold">
                      {application.resume.originalFilename || 'Resume'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {application.resume.storageType === 'external' ? 'External URL' : 'Local file'}
                    </p>
                  </div>
                </div>
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={[
                    'inline-flex items-center gap-2 rounded-lg border border-gray-200',
                    'px-3 py-2 text-sm font-semibold text-gray-700',
                  ].join(' ')}
                >
                  {application.resume.storageType === 'external'
                    ? <ExternalLink size={15} />
                    : <Download size={15} />}
                  {application.resume.storageType === 'external' ? 'Open' : 'Download'}
                </a>
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-500">
                {application.resume
                  ? 'Resume file is missing or unavailable.'
                  : 'No resume is available.'}
              </p>
            )}

            <form
              onSubmit={uploadResume}
              className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center"
            >
              <label className="flex-1 text-xs font-medium text-gray-600">
                Upload or replace resume
                <input
                  type="file"
                  accept={[
                    '.pdf',
                    '.doc',
                    '.docx',
                    'application/pdf',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                  ].join(',')}
                  disabled={uploadingResume}
                  onChange={(event) => setResumeFile(event.target.files?.[0] ?? null)}
                  className={[
                    'mt-2 block w-full text-sm file:mr-3 file:rounded-md',
                    'file:border-0 file:bg-gray-100 file:px-3 file:py-2',
                    'file:text-xs file:font-semibold',
                  ].join(' ')}
                />
              </label>
              <button
                type="submit"
                disabled={!resumeFile || uploadingResume}
                className={[
                  'rounded-lg border border-gray-200 px-3 py-2',
                  'text-sm font-semibold text-gray-700',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                ].join(' ')}
              >
                <Upload size={15} className="mr-2 inline" />
                {uploadingResume ? 'Uploading...' : 'Upload'}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-bold text-gray-900">Cover letter</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {application.coverLetter || 'No cover letter provided.'}
            </p>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <StickyNote size={18} className="text-emerald-700" />
              <h2 className="font-bold text-gray-900">Internal notes</h2>
            </div>
            <form onSubmit={handleSubmit(addNote)} className="mt-4">
              <textarea
                {...register('content', {
                  validate: (value) => {
                    const result = noteContentSchema.safeParse(value);
                    return result.success || result.error.issues[0].message;
                  },
                })}
                rows={3}
                placeholder="Add a private note..."
                className="w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-emerald-700"
              />
              {errors.content && (
                <p className="mt-1 text-xs text-red-600">{errors.content.message}</p>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className={[
                  'mt-3 rounded-lg bg-[#174b34] px-4 py-2',
                  'text-sm font-semibold text-white',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                ].join(' ')}
              >
                {isSubmitting ? 'Adding...' : 'Add note'}
              </button>
            </form>
            <div className="mt-5 space-y-3">
              {notes.map((note) => (
                <article
                  key={note._id}
                  className="rounded-lg border border-gray-100 bg-gray-50 p-3"
                >
                  <p className="text-sm text-gray-700">{note.content}</p>
                  <p className="mt-2 text-xs text-gray-500">
                    {note.author} · {new Date(note.createdAt).toLocaleString()}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-gray-900">Activity</h2>
          <div className="mt-5 space-y-5">
            {timeline.map((event) => {
              const isStageChange = event.type === 'stage_change';

              return (
                <div key={event.id} className="border-l-2 border-emerald-200 pl-4">
                  {isStageChange ? (
                    <div className="rounded-lg bg-emerald-50 p-3">
                      <p className="flex items-center gap-1 text-xs font-semibold text-emerald-800">
                        <History size={13} />
                        Stage changed
                      </p>
                      <p className="mt-1 text-sm text-gray-700">
                        Moved from{' '}
                        <strong>{event.previousStageName ?? event.previousStage}</strong>
                        {' '}to{' '}
                        <strong>{event.newStageName ?? event.newStage}</strong>
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-blue-50 p-3">
                      <p className="flex items-center gap-1 text-xs font-semibold text-blue-800">
                        <StickyNote size={13} />
                        Internal note
                      </p>
                      <p className="mt-1 text-sm text-gray-700">{event.content}</p>
                    </div>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    {event.author} · {new Date(event.timestamp).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
