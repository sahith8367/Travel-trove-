import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/axiosInstance.js';

const formatApiError = (e, fallback) => {
  const data = e.response?.data;
  const fieldMsgs = data?.errors?.map((er) => er.msg).join(' ');
  return fieldMsgs || data?.message || fallback;
};

export default function ActivitiesTab({ destinations, onSuccess, onError }) {
  const qc = useQueryClient();
  const [placeForm, setPlaceForm] = useState({
    destinationId: '',
    name: '',
    type: 'activity',
    description: '',
    priceRange: '$$',
    rating: 4.5,
  });

  useEffect(() => {
    if (destinations?.length && !placeForm.destinationId) {
      setPlaceForm((p) => ({ ...p, destinationId: destinations[0]._id }));
    }
  }, [destinations, placeForm.destinationId]);

  const { data: selectedPlaces } = useQuery({
    queryKey: ['admin', 'places', placeForm.destinationId],
    queryFn: () =>
      api.get(`/places/destination/${placeForm.destinationId}`, { params: { limit: 50 } }).then((r) => r.data.data),
    enabled: Boolean(placeForm.destinationId),
  });

  const addPlaceMutation = useMutation({
    mutationFn: () => api.post('/places', { ...placeForm, rating: Number(placeForm.rating) || 4.5 }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'places', placeForm.destinationId] });
      setPlaceForm((p) => ({ ...p, name: '', description: '' }));
      onSuccess('Activity / place added!');
    },
    onError: (e) => onError(formatApiError(e, 'Failed to add entry.')),
  });

  const deletePlaceMutation = useMutation({
    mutationFn: (id) => api.delete(`/places/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'places', placeForm.destinationId] });
      onSuccess('Entry deleted.');
    },
    onError: (e) => onError(formatApiError(e, 'Delete failed.')),
  });

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addPlaceMutation.mutate();
        }}
        className="card p-5 sm:p-6 space-y-4 max-w-3xl"
      >
        <h2 className="font-semibold text-slate-800">Add Activity, Lodging, or Dining</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <select required className="input" value={placeForm.destinationId} onChange={(e) => setPlaceForm({ ...placeForm, destinationId: e.target.value })}>
            <option value="">Select destination…</option>
            {(destinations ?? []).map((d) => (
              <option key={d._id} value={d._id}>{d.name}, {d.country}</option>
            ))}
          </select>
          <select className="input" value={placeForm.type} onChange={(e) => setPlaceForm({ ...placeForm, type: e.target.value })}>
            <option value="activity">Activity</option>
            <option value="hotel">Lodging (Hotel)</option>
            <option value="restaurant">Dining (Restaurant)</option>
          </select>
          <input required className="input" placeholder="Name *" value={placeForm.name} onChange={(e) => setPlaceForm({ ...placeForm, name: e.target.value })} />
          <div className="flex gap-2">
            <select aria-label="Price range" className="input" value={placeForm.priceRange} onChange={(e) => setPlaceForm({ ...placeForm, priceRange: e.target.value })}>
              <option value="$">$</option><option value="$$">$$</option><option value="$$$">$$$</option><option value="$$$$">$$$$</option>
            </select>
            <input aria-label="Rating out of 5" className="input" type="number" step="0.1" min="0" max="5" value={placeForm.rating} onChange={(e) => setPlaceForm({ ...placeForm, rating: e.target.value })} />
          </div>
        </div>
        <textarea rows={2} className="input resize-none" placeholder="Description" value={placeForm.description} onChange={(e) => setPlaceForm({ ...placeForm, description: e.target.value })} />
        <button type="submit" disabled={addPlaceMutation.isPending} className="btn-primary btn-sm gap-1.5">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Entry
        </button>
      </form>

      {placeForm.destinationId && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-700">
            Existing entries ({(selectedPlaces ?? []).length})
          </h3>
          {(selectedPlaces ?? []).length === 0 ? (
            <p className="text-xs text-slate-500">No entries yet for this destination.</p>
          ) : (
            selectedPlaces.map((p) => (
              <div key={p._id} className="card p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500 capitalize">
                    {p.type === 'hotel' ? 'Lodging' : p.type === 'restaurant' ? 'Dining' : 'Activity'} · {p.priceRange} · {p.rating ?? '—'} ★
                  </p>
                </div>
                <button
                  onClick={() => confirm(`Delete "${p.name}"?`) && deletePlaceMutation.mutate(p._id)}
                  className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
