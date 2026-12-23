import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import { api } from '../../api/axiosInstance.js';

export default function ItinerariesTab({ onSuccess, onError }) {
  const qc = useQueryClient();

  const { data: itineraries, isPending } = useQuery({
    queryKey: ['admin', 'itineraries'],
    queryFn: () => api.get('/itineraries/all').then((r) => r.data.data),
  });

  const deleteItinMutation = useMutation({
    mutationFn: (id) => api.delete(`/itineraries/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'itineraries'] });
      onSuccess('Itinerary deleted.');
    },
    onError: (e) => onError(e.response?.data?.message || 'Delete failed.'),
  });

  if (isPending) {
    return <Loader2 className="h-6 w-6 animate-spin text-brand-600" />;
  }

  return (
    <div className="space-y-3">
      <Link to="/itineraries/new" className="btn-primary btn-sm w-fit gap-1.5">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Itinerary
      </Link>

      {(itineraries ?? []).length === 0 ? (
        <div className="empty-state py-10">
          <p className="font-semibold text-slate-700">No itineraries found</p>
        </div>
      ) : (
        itineraries.map((it) => (
          <div key={it._id} className="card p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Link to={`/itineraries/${it._id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                {it.title}
              </Link>
              <p className="text-xs text-slate-500">
                by {it.ownerId?.name ?? 'Unknown'} · {it.destinationId?.name ?? 'No destination'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link to={`/itineraries/${it._id}/edit`} className="btn-secondary btn-sm gap-1">
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
              </Link>
              <button
                onClick={() => confirm(`Delete "${it.title}"?`) && deleteItinMutation.mutate(it._id)}
                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                aria-label={`Delete ${it.title}`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
