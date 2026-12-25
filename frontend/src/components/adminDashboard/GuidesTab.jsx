import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Check, Upload, Loader2 } from 'lucide-react';
import { destinationService } from '../../services/destinationService.js';
import { useUploadImageMutation } from '../../hooks/useAdmin.js';
import { getGalleryForDestination } from '../../utils/destinationImages.js';
import { splitCommaList } from '../../utils/date.js';
import { EMPTY_GUIDE_FORM } from '../../utils/constants.js';
import { extractApiError } from '../../utils/format.js';

export default function GuidesTab({ destinations, onSuccess, onError }) {
  const qc = useQueryClient();
  const fileRef = useRef(null);
  const [editingDestId, setEditingDestId] = useState(null);
  const [guideForm, setGuideForm] = useState(EMPTY_GUIDE_FORM);

  const guideGallery = getGalleryForDestination(guideForm.name.trim());

  const uploadMutation = useUploadImageMutation(
    (res) => {
      if (res?.data?.url) {
        setGuideForm((prev) => ({ ...prev, image: res.data.url }));
      }
      if (fileRef.current) fileRef.current.value = '';
      onSuccess('Cover image uploaded! Click Save to apply.');
    },
    (e) => onError(extractApiError(e, 'Upload failed.'))
  );

  const saveGuideMutation = useMutation({
    mutationFn: () => {
      const wasEditing = Boolean(editingDestId);
      const payload = {
        name: guideForm.name.trim(),
        country: guideForm.country.trim(),
        description: guideForm.description.trim(),
        history: guideForm.history.trim(),
        culture: guideForm.culture.trim(),
        attractions: splitCommaList(guideForm.attractions),
        activities: splitCommaList(guideForm.activities),
        tags: splitCommaList(guideForm.tags),
        bestSeasons: splitCommaList(guideForm.bestSeasons),
        avgBudgetPerDay: guideForm.avgBudgetPerDay ? Number(guideForm.avgBudgetPerDay) : undefined,
        ...(guideForm.image
          ? { images: [guideForm.image] }
          : !wasEditing
          ? { images: [guideGallery[0]] }
          : {}),
      };
      const req = wasEditing
        ? destinationService.update(editingDestId, payload)
        : destinationService.create(payload);
      return req.then(() => ({ wasEditing }));
    },
    onSuccess: ({ wasEditing }) => {
      qc.invalidateQueries({ queryKey: ['destinations'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setEditingDestId(null);
      setGuideForm(EMPTY_GUIDE_FORM);
      onSuccess(wasEditing ? 'Guide updated!' : 'Destination guide added!');
    },
    onError: (e) => onError(extractApiError(e, 'Failed to save guide.')),
  });

  const deleteGuideMutation = useMutation({
    mutationFn: (id) => destinationService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['destinations'] });
      qc.invalidateQueries({ queryKey: ['admin'] });
      onSuccess('Guide deleted.');
    },
    onError: (e) => onError(extractApiError(e, 'Delete failed.')),
  });

  const startEdit = (d) => {
    setEditingDestId(d._id);
    setGuideForm({
      name: d.name || '',
      country: d.country || '',
      description: d.description || '',
      history: d.history || '',
      culture: d.culture || '',
      attractions: (d.attractions ?? []).join(', '),
      activities: (d.activities ?? []).join(', '),
      tags: (d.tags ?? []).join(', '),
      bestSeasons: (d.bestSeasons ?? []).join(', '),
      avgBudgetPerDay: d.avgBudgetPerDay ?? '',
      image: d.images?.[0] || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveGuideMutation.mutate();
        }}
        className="card p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-semibold text-slate-800">
          {editingDestId ? 'Edit Guide / Destination' : 'Add Guide / Destination'}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="Destination name *" required value={guideForm.name} onChange={(e) => setGuideForm({ ...guideForm, name: e.target.value })} />
          <input className="input" placeholder="Country" value={guideForm.country} onChange={(e) => setGuideForm({ ...guideForm, country: e.target.value })} />
          <input className="input" type="number" min="0" placeholder="Avg budget per day (₹)" value={guideForm.avgBudgetPerDay} onChange={(e) => setGuideForm({ ...guideForm, avgBudgetPerDay: e.target.value })} />
          <input className="input" placeholder="Best seasons (comma-separated)" value={guideForm.bestSeasons} onChange={(e) => setGuideForm({ ...guideForm, bestSeasons: e.target.value })} />
          <input className="input" placeholder="Tags (comma-separated)" value={guideForm.tags} onChange={(e) => setGuideForm({ ...guideForm, tags: e.target.value })} />
          <input className="input" placeholder="Attractions (comma-separated)" value={guideForm.attractions} onChange={(e) => setGuideForm({ ...guideForm, attractions: e.target.value })} />
          <input className="input sm:col-span-2" placeholder="Activities (comma-separated)" value={guideForm.activities} onChange={(e) => setGuideForm({ ...guideForm, activities: e.target.value })} />
        </div>
        <textarea rows={2} className="input resize-none" placeholder="Summary / description" value={guideForm.description} onChange={(e) => setGuideForm({ ...guideForm, description: e.target.value })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <textarea rows={2} className="input resize-none" placeholder="History" value={guideForm.history} onChange={(e) => setGuideForm({ ...guideForm, history: e.target.value })} />
          <textarea rows={2} className="input resize-none" placeholder="Culture" value={guideForm.culture} onChange={(e) => setGuideForm({ ...guideForm, culture: e.target.value })} />
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="label-xs mb-0">Cover Photo (choose from gallery or upload)</span>
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                id="guide-cover-upload"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadMutation.mutate(file);
                }}
              />
              <label htmlFor="guide-cover-upload" className="btn-secondary btn-sm gap-1.5 cursor-pointer">
                {uploadMutation.isPending
                  ? <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Uploading…</>
                  : <><Upload className="h-3.5 w-3.5" aria-hidden="true" /> Upload Image</>}
              </label>
            </div>
          </div>

          {guideForm.image && !guideGallery.includes(guideForm.image) && (
            <div className="flex items-center gap-3 rounded-lg border border-brand-200 bg-brand-50/50 p-2">
              <img src={guideForm.image} alt="Uploaded cover preview" className="h-12 w-16 rounded object-cover" />
              <span className="text-xs font-medium text-brand-800 truncate">Using: {guideForm.image}</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="radiogroup" aria-label="Choose guide cover photo">
            {guideGallery.map((imgUrl, idx) => {
              const active = (guideForm.image || guideGallery[0]) === imgUrl;
              return (
                <button
                  key={imgUrl}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setGuideForm({ ...guideForm, image: imgUrl })}
                  className={`relative h-16 overflow-hidden rounded-lg border-2 ${active ? 'border-brand-600 ring-2 ring-brand-500/30' : 'border-transparent hover:border-brand-300'}`}
                >
                  <img src={imgUrl} alt={`Cover option ${idx + 1}`} className="h-full w-full object-cover" />
                  {active && (
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2">
          <button type="submit" disabled={saveGuideMutation.isPending} className="btn-primary btn-sm gap-1.5">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {editingDestId ? 'Save Changes' : 'Add Guide'}
          </button>
          {editingDestId && (
            <button type="button" onClick={() => { setEditingDestId(null); setGuideForm(EMPTY_GUIDE_FORM); }} className="btn-secondary btn-sm">
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="space-y-2">
        {(destinations ?? []).map((d) => (
          <div key={d._id} className="card p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {d.images?.[0] && (
                <img
                  src={d.images[0]}
                  alt={d.name}
                  className="h-12 w-16 shrink-0 rounded-lg object-cover bg-slate-100"
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              )}
              <div className="min-w-0">
                <Link to={`/destinations/${d._id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                  {d.name}
                </Link>
                <p className="text-xs text-slate-500">
                  {d.country} · ₹{(d.avgBudgetPerDay ?? 0).toLocaleString()}/day
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => startEdit(d)} className="btn-secondary btn-sm gap-1">
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
              </button>
              <button
                onClick={() => confirm(`Delete ${d.name} and its places, favourites, and reviews?`) && deleteGuideMutation.mutate(d._id)}
                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                aria-label={`Delete ${d.name}`}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
