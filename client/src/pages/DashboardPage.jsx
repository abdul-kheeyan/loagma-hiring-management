// Displays database-derived application summary metrics.
import { useCallback, useEffect, useState } from 'react';
import { BriefcaseBusiness, CalendarCheck, CheckCircle2, CirclePlus, UserX } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { LoadingState } from '../components/LoadingState.jsx';
import { ErrorState } from '../components/ErrorState.jsx';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setError('');

    try {
      setStats(await apiRequest('/dashboard/stats'));
    } catch (failure) {
      setError(failure.message);
    }
  }, []);

  useEffect(() => {
    let active = true;

    apiRequest('/dashboard/stats')
      .then((result) => {
        if (active) setStats(result);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });

    // Prevent updates if the dashboard unmounts before the request finishes.
    return () => { active = false; };
  }, []);

  if (error) {
    return <ErrorState message={error} onRetry={loadStats} />;
  }

  if (!stats) {
    return <LoadingState label="Loading dashboard..." />;
  }

  const cards = [
    ['Total applications', stats.totalApplications, BriefcaseBusiness],
    ['New applications', stats.newApplications, CirclePlus],
    ['Shortlisted', stats.shortlistedCandidates, CheckCircle2],
    ['Interview stage', stats.interviewCandidates, CalendarCheck],
    ['Rejected', stats.rejectedCandidates, UserX],
  ];
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Hiring overview</h1>
      <p className="mt-1 text-sm text-gray-500">
        Live application metrics from MongoDB.
      </p>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value, Icon]) => (
          <section
            key={label}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">{label}</p>
              <Icon size={18} className="text-emerald-700" />
            </div>
            <p className="mt-4 text-3xl font-bold text-gray-900">{value}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
