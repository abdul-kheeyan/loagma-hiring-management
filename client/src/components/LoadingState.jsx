// Displays a reusable loading state.
export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
      {label}
    </div>
  );
}
