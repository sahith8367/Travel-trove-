import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { destinationService } from '../../services/destinationService.js';
import { useDestinationPlaces } from '../../hooks/useDestinations.js';
import { extractApiError, getPlaceLabel } from '../../utils/format.js';

const EMPTY_PLACE = { name: '', type: 'activity', description: '', priceRange: '$$', rating: 4.5 };

export default function ActivitiesTab({ destinations, onSuccess, onError }) {
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState(null);
  const [placeForm, setPlaceForm] = useState({ destinationId: '', ...EMPTY_PLACE });

  useEffect(() => {
    if (destinations?.length && !placeForm.destinationId) {
      setPlaceForm((p) => ({ ...p, destinationId: destinations[0]._id }));
    }
  }, [destinations, placeForm.destinationId]);

  const { data: selectedPlaces } = useDestinationPlaces(
    placeForm.destinationId,
    { limit: 50 },
    { queryKey: ['admin', 'places', placeForm.destinationId] }
  );

  const resetForm = () => {
    setEditingId(null);
    setPlaceForm((p) => ({ destinationId: p.destinationId, ...EMPTY_PLACE }));
  };

  const savePlaceMutation = useMutation({
    mutationFn: () => {
      const payload = { ...placeForm, rating: Number(placeForm.rating) || 4.5 };
      return editingId
        ? destinationService.updatePlace(editingId, payload)
        : destinationService.createPlace(payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'places', placeForm.destinationId] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      qc.invalidateQueries({ queryKey: ['places'] });
      onSuccess(editingId ? 'Entry updated!' : 'Activity / place added!');
      resetForm();
    },
    onError: (e) => onError(extractApiError(e, 'Failed to save entry.')),
  });

  const deletePlaceMutation = useMutation({
    mutationFn: (id) => destinationService.deletePlace(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'places', placeForm.destinationId] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      qc.invalidateQueries({ queryKey: ['places'] });
      onSuccess('Entry deleted.');
    },
    onError: (e) => onError(extractApiError(e, 'Delete failed.')),
  });

  const startEdit = (p) => {
    setEditingId(p._id);
    setPlaceForm({
      destinationId: p.destinationId || placeForm.destinationId,
      name: p.name || '',
      type: p.type || 'activity',
      description: p.description || '',
      priceRange: p.priceRange || '$$',
      rating: p.rating ?? 4.5,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          savePlaceMutation.mutate();
        }}
        className="card p-5 sm:p-6 space-y-4 max-w-3xl"
      >
        <h2 className="font-semibold text-slate-800">
          {editingId ? 'Edit Activity, Lodging, or Dining' : 'Add Activity, Lodging, or Dining'}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <select required className="input" value={placeForm.destinationId} onChange={(e) => { setEditingId(null); setPlaceForm({ ...placeForm, destinationId: e.target.value }); }}>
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
        <div className="flex gap-2">
          <button type="submit" disabled={savePlaceMutation.isPending} className="btn-primary btn-sm gap-1.5">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {editingId ? 'Save Changes' : 'Add Entry'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-secondary btn-sm">Cancel Edit</button>
          )}
        </div>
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
                    {getPlaceLabel(p.type)} · {p.priceRange} · {p.rating ?? '—'} ★
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => startEdit(p)} className="btn-secondary btn-sm gap-1">
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                  </button>
                  <button
                    onClick={() => confirm(`Delete "${p.name}"?`) && deletePlaceMutation.mutate(p._id)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    aria-label={`Delete ${p.name}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
