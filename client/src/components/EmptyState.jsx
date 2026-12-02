// Displays a reusable empty result state.
export function EmptyState({
  title = 'No results',
  message = 'Nothing matches this view.',
}) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
      <h3 className="font-semibold text-gray-900">{title}</h3>
      <p className="mt-1 text-sm text-gray-500">{message}</p>
    </div>
  );
}
