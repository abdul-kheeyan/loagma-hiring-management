// Displays configured job pipelines.
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { LoadingState } from '../components/LoadingState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export default function JobsPage() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Keep the request reusable for both the initial load and the retry action.
  const fetchJobs = useCallback(() => apiRequest('/jobs'), []);

  const loadJobs = useCallback(async () => {
    setError('');
    setLoading(true);

    try {
      setJobs(await fetchJobs());
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLoading(false);
    }
  }, [fetchJobs]);

  useEffect(() => {
    let isCurrent = true;

    fetchJobs()
      .then((result) => {
        if (isCurrent) setJobs(result);
      })
      .catch((failure) => {
        if (isCurrent) setError(failure.message);
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    // Ignore the result if the page unmounts before the request finishes.
    return () => {
      isCurrent = false;
    };
  }, [fetchJobs]);

  if (error) {
    return <ErrorState message={error} onRetry={loadJobs} />;
  }

  if (loading || !jobs) {
    return <LoadingState label="Loading jobs..." />;
  }

  if (jobs.length === 0) {
    return <EmptyState title="No active jobs" message="Active job pipelines will appear here." />;
  }

  return (
    <div><h1 className="text-2xl font-bold text-gray-900">Jobs</h1><div className="mt-6 grid gap-5 lg:grid-cols-2">
      {jobs.map((job) => (
        <section key={job._id} className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-lg font-bold text-gray-900">{job.title}</p>
          <p className="mt-1 text-sm text-gray-500">
            {job.department} · {job.location}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {[...job.stages]
              .sort((first, second) => first.order - second.order)
              .map((stage) => (
                <span
                  key={stage.key}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    stage.isRejection ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {stage.name}
                </span>
              ))}
          </div>
        </section>
      ))}
    </div>
    </div>
  );
}
