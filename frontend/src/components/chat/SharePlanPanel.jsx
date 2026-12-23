import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

export default function SharePlanPanel({ itineraries, onShare, onClose }) {
  return (
    <div className="mb-3 card p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Share a Travel Plan</span>
        <button
          onClick={onClose}
          aria-label="Close share panel"
          className="rounded-lg p-1 hover:bg-slate-100 text-slate-400"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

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
                onClick={() => onShare(it)}
                className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-brand-50"
              >
                <span className="font-medium text-slate-800 truncate">{it.title}</span>
                <span className="text-xs font-semibold text-brand-600 shrink-0 ml-2">Send</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
