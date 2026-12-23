import { Link } from 'react-router-dom';
import { X, Loader2 } from 'lucide-react';

export default function SharePlanPanel({
  itineraries,
  sharing = false,
  error = '',
  onShare,
  onClose,
}) {
  return (
    <div className="mb-3 card p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Share a Travel Plan</span>
        <button
          onClick={onClose}
          aria-label="Close share panel"
          className="rounded-lg p-1 hover:bg-slate-100 text-slate-400"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      )}

      {!itineraries?.length ? (
        <p className="text-xs text-slate-500">
          You have no saved itineraries yet.{' '}
          <Link to="/itineraries/new" className="text-brand-600 underline">Create one</Link>.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
          {itineraries.map((it) => (
            <li key={it._id}>
              <button
                type="button"
                disabled={sharing}
                onClick={() => onShare(it)}
                className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="font-medium text-slate-800 truncate">{it.title}</span>
                <span className="text-xs font-semibold text-brand-600 shrink-0 ml-2 inline-flex items-center gap-1">
                  {sharing ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : 'Send'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
