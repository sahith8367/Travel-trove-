import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2, Loader2, Search } from 'lucide-react';
import { useAllItineraries, useDeleteItineraryMutation } from '../../hooks/useItineraries.js';
import { extractApiError } from '../../utils/format.js';

export default function ItinerariesTab({ onSuccess, onError }) {
  const { data: itineraries, isPending } = useAllItineraries();
  const [search, setSearch] = useState('');

  const deleteItinMutation = useDeleteItineraryMutation(
    () => onSuccess('Itinerary deleted.'),
    (e) => onError(extractApiError(e, 'Delete failed.'))
  );

  if (isPending) {
    return <Loader2 className="h-6 w-6 animate-spin text-brand-600" />;
  }

  const q = search.trim().toLowerCase();
  const filtered = (itineraries ?? []).filter((it) =>
    !q ||
    it.title?.toLowerCase().includes(q) ||
    it.ownerId?.name?.toLowerCase().includes(q) ||
    it.destinationId?.name?.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/itineraries/new" className="btn-primary btn-sm gap-1.5">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Itinerary
        </Link>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            className="input pl-9"
            placeholder="Filter by title, owner, destination…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state py-10">
          <p className="font-semibold text-slate-700">No itineraries found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((it) => (
            <div key={it._id} className="card p-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <Link to={`/itineraries/${it._id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                  {it.title}
                </Link>
                <p className="text-xs text-slate-500">
                  by {it.ownerId?.name ?? 'Unknown'} · {it.destinationId?.name ?? 'No destination'} · {it.days?.length ?? 0} day{(it.days?.length ?? 0) !== 1 ? 's' : ''} · ♥ {it.favoritesCount ?? 0}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link to={`/itineraries/${it._id}/edit`} className="btn-secondary btn-sm gap-1">
                  <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                </Link>
                <button
                  onClick={() => confirm(`Delete "${it.title}" and its reviews and favourites?`) && deleteItinMutation.mutate(it._id)}
                  className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  aria-label={`Delete ${it.title}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
