// Provides searchable, filtered, paginated applications table.
import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api.js';
import { LoadingState } from '../components/LoadingState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [jobId, setJobId] = useState('');
  const [stage, setStage] = useState('');
  const [sort, setSort] = useState('newest');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Show only stages that belong to the selected job; stage names can vary by job.
  const availableStages = [...new Map(
    jobs
      .filter((job) => !jobId || job._id === jobId)
      .flatMap((job) => job.stages.map((item) => [item.key, item.name]))
      .map(([key, name]) => [key, { key, name }]),
  ).values()];

  async function load(page = pagination.page) {
    setLoading(true);
    setError('');

    const parameters = new URLSearchParams({ page, limit: '20', sort });
    if (search) parameters.set('search', search);
    if (jobId) parameters.set('jobId', jobId);
    if (stage) parameters.set('stage', stage);
    if (startDate) {
      parameters.set(
        'startDate',
        new Date(`${startDate}T00:00:00.000Z`).toISOString(),
      );
    }
    if (endDate) {
      parameters.set(
        'endDate',
        new Date(`${endDate}T23:59:59.999Z`).toISOString(),
      );
    }

    try {
      const result = await apiRequest(`/applications?${parameters}`);
      setApplications(result.items);
      setPagination(result.pagination);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    apiRequest('/jobs')
      .then((result) => {
        if (active) setJobs(result);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;

    apiRequest('/applications?page=1&limit=20&sort=newest')
      .then((result) => {
        if (!active) return;
        setApplications(result.items);
        setPagination(result.pagination);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  function stageName(application) {
    return application.job?.stages?.find(
      (item) => item.key === application.currentStage,
    )?.name ?? application.currentStage;
  }

  const applicationCount = pagination.total ?? 0;
  const applicationLabel = applicationCount === 1 ? 'application' : 'applications';

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Applications</h1>
          <p className="mt-1 text-sm text-gray-500">
            {applicationCount} {applicationLabel} in the hiring pipeline
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 lg:flex-row">
        <label className="relative flex-1">
          <Search size={17} className="absolute left-3 top-3 text-gray-400" />
          <input
            aria-label="Search applicants by name, email, or phone"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && load(1)}
            placeholder="Search name, email, or phone"
            className={[
              'h-10 w-full rounded-lg border border-gray-200 pl-10 pr-3',
              'text-sm outline-none focus:border-emerald-700',
            ].join(' ')}
          />
        </label>

        <select
          value={jobId}
          onChange={(event) => {
            setJobId(event.target.value);
            setStage('');
          }}
          aria-label="Filter by job"
          className="h-10 rounded-lg border border-gray-200 px-3 text-sm text-gray-700"
        >
          <option value="">All jobs</option>
          {jobs.map((job) => (
            <option key={job._id} value={job._id}>
              {job.title}
            </option>
          ))}
        </select>

        <select
          value={stage}
          onChange={(event) => setStage(event.target.value)}
          aria-label="Filter by hiring stage"
          className="h-10 rounded-lg border border-gray-200 px-3 text-sm text-gray-700"
        >
          <option value="">All stages</option>
          {availableStages.map((item) => (
            <option key={item.key} value={item.key}>
              {item.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          aria-label="Start date"
          className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
        />
        <input
          type="date"
          value={endDate}
          onChange={(event) => setEndDate(event.target.value)}
          aria-label="End date"
          className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
        />

        <select
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          aria-label="Sort applications"
          className="h-10 rounded-lg border border-gray-200 px-3 text-sm"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>

        <button
          type="button"
          onClick={() => load(1)}
          className="h-10 rounded-lg bg-[#174b34] px-4 text-sm font-semibold text-white"
        >
          <SlidersHorizontal size={16} className="mr-2 inline" />
          Apply
        </button>
      </div>

      {error ? (
        <div className="mt-5">
          <ErrorState message={error} onRetry={() => load(1)} />
        </div>
      ) : loading ? (
        <div className="mt-5">
          <LoadingState />
        </div>
      ) : applications.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="No applications found"
            message="Try clearing filters or changing the search."
          />
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3">Applicant</th>
                  <th className="px-5 py-3">Job</th>
                  <th className="px-5 py-3">Stage</th>
                  <th className="px-5 py-3">Applied</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application._id} className="border-b border-gray-100 last:border-0">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">
                        {application.applicant?.fullName}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {application.applicant?.email} · {application.applicant?.phone}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-gray-700">
                      {application.job?.title}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        {stageName(application)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      {new Date(application.appliedAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        to={`/applications/${application._id}`}
                        className="font-semibold text-[#174b34] hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <button
            disabled={pagination.page <= 1}
            onClick={() => load(pagination.page - 1)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => load(pagination.page + 1)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
