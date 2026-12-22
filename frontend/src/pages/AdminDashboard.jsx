import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldAlert, Plus, Trash2, Edit2, Loader2, Star, CheckCircle2 } from 'lucide-react';

const TABS = ['Guides', 'Places & Activities', 'Itineraries', 'All Reviews'];

export default function AdminDashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState('Guides');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Guide form state
  const [editingDestId, setEditingDestId] = useState(null);
  const [guideForm, setGuideForm] = useState({
    name: '', country: '', description: '', history: '', culture: '',
    attractions: '', activities: '', tags: '', bestSeasons: '', avgBudgetPerDay: '', image: '',
  });

  // Place / Activity form state
  const [placeForm, setPlaceForm] = useState({
    destinationId: '', name: '', type: 'activity', description: '', priceRange: '$$', rating: 4.5,
  });

  // Review filters
  const [revType, setRevType] = useState('');
  const [revLoc, setRevLoc] = useState('');
  const [revAct, setRevAct] = useState('');

  const isAdmin = user?.role === 'admin';

  const { data: destinations } = useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn:  () => api.get('/destinations', { params: { limit: 50 } }).then((r) => r.data.data),
    enabled:  isAdmin,
  });

  const { data: itineraries, isPending: itinPending } = useQuery({
    queryKey: ['admin', 'itineraries'],
    queryFn:  () => api.get('/itineraries/all').then((r) => r.data.data),
    enabled:  isAdmin && tab === 'Itineraries',
  });

  const { data: reviewsData, isPending: revPending } = useQuery({
    queryKey: ['admin', 'reviews', revType, revLoc, revAct],
    queryFn:  () => api.get('/reviews/all', {
      params: {
        ...(revType ? { targetType: revType } : {}),
        ...(revLoc.trim() ? { location: revLoc.trim() } : {}),
        ...(revAct.trim() ? { activity: revAct.trim() } : {}),
      },
    }).then((r) => r.data),
    enabled: isAdmin && tab === 'All Reviews',
  });

  const notify = (text) => {
    setErr(''); setMsg(text);
    setTimeout(() => setMsg(''), 3500);
  };

  const splitList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

  const saveGuideMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: guideForm.name.trim(),
        country: guideForm.country.trim(),
        description: guideForm.description.trim(),
        history: guideForm.history.trim(),
        culture: guideForm.culture.trim(),
        attractions: splitList(guideForm.attractions),
        activities: splitList(guideForm.activities),
        tags: splitList(guideForm.tags),
        bestSeasons: splitList(guideForm.bestSeasons),
        avgBudgetPerDay: guideForm.avgBudgetPerDay ? Number(guideForm.avgBudgetPerDay) : undefined,
        images: guideForm.image.trim() ? [guideForm.image.trim()] : [],
      };
      return editingDestId
        ? api.put(`/destinations/${editingDestId}`, payload)
        : api.post('/destinations', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['destinations'] });
      setEditingDestId(null);
      setGuideForm({ name: '', country: '', description: '', history: '', culture: '', attractions: '', activities: '', tags: '', bestSeasons: '', avgBudgetPerDay: '', image: '' });
      notify(editingDestId ? 'Guide updated!' : 'Destination guide added!');
    },
    onError: (e) => setErr(e.response?.data?.message || 'Failed to save guide.'),
  });

  const deleteGuideMutation = useMutation({
    mutationFn: (id) => api.delete(`/destinations/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['destinations'] }); notify('Guide deleted.'); },
    onError: (e) => setErr(e.response?.data?.message || 'Delete failed.'),
  });

  const { data: selectedPlaces } = useQuery({
    queryKey: ['admin', 'places', placeForm.destinationId],
    queryFn:  () => api.get(`/places/destination/${placeForm.destinationId}`, { params: { limit: 50 } }).then((r) => r.data.data),
    enabled:  isAdmin && tab === 'Places & Activities' && Boolean(placeForm.destinationId),
  });

  const addPlaceMutation = useMutation({
    mutationFn: () => api.post('/places', {
      ...placeForm,
      rating: Number(placeForm.rating) || 4.5,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'places', placeForm.destinationId] });
      setPlaceForm((p) => ({ ...p, name: '', description: '' }));
      notify('Place / activity added!');
    },
    onError: (e) => setErr(e.response?.data?.message || 'Failed to add place.'),
  });

  const deletePlaceMutation = useMutation({
    mutationFn: (id) => api.delete(`/places/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'places', placeForm.destinationId] });
      notify('Entry deleted.');
    },
    onError: (e) => setErr(e.response?.data?.message || 'Delete failed.'),
  });

  const deleteItinMutation = useMutation({
    mutationFn: (id) => api.delete(`/itineraries/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'itineraries'] }); notify('Itinerary deleted.'); },
    onError: (e) => setErr(e.response?.data?.message || 'Delete failed.'),
  });

  const deleteRevMutation = useMutation({
    mutationFn: (id) => api.delete(`/reviews/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'reviews'] }); notify('Review deleted.'); },
    onError: (e) => setErr(e.response?.data?.message || 'Delete failed.'),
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

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="card border-rose-200 bg-rose-50 p-10 text-center" role="alert">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-rose-600" aria-hidden="true" />
          <h1 className="text-xl font-bold text-rose-800">Permission denied</h1>
          <p className="mt-2 text-sm text-rose-700">
            This area is restricted to Traveltrove administrators.
          </p>
          <Link to="/" className="btn-primary mt-5">Back to Guides</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Manage destination guides, activities, itineraries, and all community reviews.</p>
      </div>

      {msg && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{err}</div>
      )}

      <div className="overflow-x-auto">
        <div className="tab-nav w-fit" role="tablist">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`tab-btn whitespace-nowrap ${tab === t ? 'tab-active' : ''}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ── GUIDES ── */}
      {tab === 'Guides' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => { e.preventDefault(); saveGuideMutation.mutate(); }}
            className="card p-5 space-y-3"
          >
            <h2 className="font-semibold text-slate-800">{editingDestId ? 'Edit Guide' : 'Add Destination Guide'}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="input-sm" placeholder="Destination name *" required value={guideForm.name} onChange={(e) => setGuideForm({ ...guideForm, name: e.target.value })} />
              <input className="input-sm" placeholder="Country" value={guideForm.country} onChange={(e) => setGuideForm({ ...guideForm, country: e.target.value })} />
              <input className="input-sm" placeholder="Cover Image URL" value={guideForm.image} onChange={(e) => setGuideForm({ ...guideForm, image: e.target.value })} />
              <input className="input-sm" type="number" min="0" placeholder="Avg budget per day (₹)" value={guideForm.avgBudgetPerDay} onChange={(e) => setGuideForm({ ...guideForm, avgBudgetPerDay: e.target.value })} />
              <input className="input-sm" placeholder="Tags (comma-separated)" value={guideForm.tags} onChange={(e) => setGuideForm({ ...guideForm, tags: e.target.value })} />
              <input className="input-sm" placeholder="Best seasons (comma-separated)" value={guideForm.bestSeasons} onChange={(e) => setGuideForm({ ...guideForm, bestSeasons: e.target.value })} />
              <input className="input-sm" placeholder="Attractions (comma-separated)" value={guideForm.attractions} onChange={(e) => setGuideForm({ ...guideForm, attractions: e.target.value })} />
              <input className="input-sm" placeholder="Activities (comma-separated)" value={guideForm.activities} onChange={(e) => setGuideForm({ ...guideForm, activities: e.target.value })} />
            </div>
            <textarea rows={2} className="input-sm resize-none" placeholder="Summary / description" value={guideForm.description} onChange={(e) => setGuideForm({ ...guideForm, description: e.target.value })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <textarea rows={2} className="input-sm resize-none" placeholder="History" value={guideForm.history} onChange={(e) => setGuideForm({ ...guideForm, history: e.target.value })} />
              <textarea rows={2} className="input-sm resize-none" placeholder="Culture" value={guideForm.culture} onChange={(e) => setGuideForm({ ...guideForm, culture: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saveGuideMutation.isPending} className="btn-primary btn-sm gap-1.5">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {editingDestId ? 'Save Changes' : 'Add Guide'}
              </button>
              {editingDestId && (
                <button type="button" onClick={() => setEditingDestId(null)} className="btn-secondary btn-sm">Cancel Edit</button>
              )}
            </div>
          </form>

          <div className="space-y-2">
            {(destinations ?? []).map((d) => (
              <div key={d._id} className="card p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link to={`/destinations/${d._id}`} className="font-semibold text-slate-900 hover:text-brand-700">{d.name}</Link>
                  <p className="text-xs text-slate-500">{d.country} · ₹{(d.avgBudgetPerDay ?? 0).toLocaleString()}/day</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => startEdit(d)} className="btn-secondary btn-sm gap-1"><Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit</button>
                  <button
                    onClick={() => confirm(`Delete ${d.name}?`) && deleteGuideMutation.mutate(d._id)}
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
      )}

      {/* ── PLACES & ACTIVITIES ── */}
      {tab === 'Places & Activities' && (
        <div className="space-y-6">
          <form onSubmit={(e) => { e.preventDefault(); addPlaceMutation.mutate(); }} className="card p-5 space-y-3 max-w-2xl">
            <h2 className="font-semibold text-slate-800">Add Lodging, Dining, or Activity</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <select required className="input-sm" value={placeForm.destinationId} onChange={(e) => setPlaceForm({ ...placeForm, destinationId: e.target.value })}>
                <option value="">Select destination…</option>
                {(destinations ?? []).map((d) => <option key={d._id} value={d._id}>{d.name}, {d.country}</option>)}
              </select>
              <select className="input-sm" value={placeForm.type} onChange={(e) => setPlaceForm({ ...placeForm, type: e.target.value })}>
                <option value="activity">Activity</option>
                <option value="hotel">Lodging (Hotel)</option>
                <option value="restaurant">Dining (Restaurant)</option>
              </select>
              <input required className="input-sm" placeholder="Name *" value={placeForm.name} onChange={(e) => setPlaceForm({ ...placeForm, name: e.target.value })} />
              <div className="flex gap-2">
                <select className="input-sm" value={placeForm.priceRange} onChange={(e) => setPlaceForm({ ...placeForm, priceRange: e.target.value })}>
                  <option value="$">$</option><option value="$$">$$</option><option value="$$$">$$$</option><option value="$$$$">$$$$</option>
                </select>
                <input className="input-sm" type="number" step="0.1" min="0" max="5" value={placeForm.rating} onChange={(e) => setPlaceForm({ ...placeForm, rating: e.target.value })} />
              </div>
            </div>
            <textarea rows={2} className="input-sm resize-none" placeholder="Description" value={placeForm.description} onChange={(e) => setPlaceForm({ ...placeForm, description: e.target.value })} />
            <button type="submit" disabled={addPlaceMutation.isPending} className="btn-primary btn-sm">Add Entry</button>
          </form>

          {placeForm.destinationId && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-700">Existing entries for selected destination</h3>
              {(selectedPlaces ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">No entries yet.</p>
              ) : (
                selectedPlaces.map((p) => (
                  <div key={p._id} className="card p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500 capitalize">{p.type} · {p.priceRange} · {p.rating ?? '—'} ★</p>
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
      )}

      {/* ── ITINERARIES ── */}
      {tab === 'Itineraries' && (
        itinPending ? <Loader2 className="h-6 w-6 animate-spin text-brand-600" /> : (
          <div className="space-y-3">
            <Link to="/itineraries/new" className="btn-primary btn-sm w-fit gap-1.5">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New Itinerary
            </Link>
            {(itineraries ?? []).map((it) => (
              <div key={it._id} className="card p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Link to={`/itineraries/${it._id}`} className="font-semibold text-slate-900 hover:text-brand-700">{it.title}</Link>
                  <p className="text-xs text-slate-500">by {it.ownerId?.name ?? 'Unknown'} · {it.destinationId?.name ?? 'No destination'}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to={`/itineraries/${it._id}/edit`} className="btn-secondary btn-sm">Edit</Link>
                  <button
                    onClick={() => confirm(`Delete "${it.title}"?`) && deleteItinMutation.mutate(it._id)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    aria-label={`Delete ${it.title}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* ── ALL REVIEWS ── */}
      {tab === 'All Reviews' && (
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <select className="input-sm" value={revType} onChange={(e) => setRevType(e.target.value)}>
              <option value="">All types</option>
              <option value="destination">Destination guides</option>
              <option value="itinerary">Itineraries</option>
              <option value="package">Packages</option>
            </select>
            <input className="input-sm" placeholder="Filter by location…" value={revLoc} onChange={(e) => setRevLoc(e.target.value)} />
            <input className="input-sm" placeholder="Filter by activity…" value={revAct} onChange={(e) => setRevAct(e.target.value)} />
          </div>
          {revPending ? <Loader2 className="h-6 w-6 animate-spin text-brand-600" /> : (
            <div className="space-y-2">
              {(reviewsData?.data ?? []).map((r) => (
                <div key={r._id} className="card p-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900">{r.userId?.name ?? 'User'}</span>
                      <span className="badge-muted capitalize">{r.targetType}</span>
                      <span className="flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" /> {r.rating}/5
                      </span>
                      {r.location && <span className="badge-muted">{r.location}</span>}
                      {r.activity && <span className="badge-brand">{r.activity}</span>}
                    </div>
                    {r.text && <p className="mt-1 text-sm text-slate-700">{r.text}</p>}
                  </div>
                  <button
                    onClick={() => confirm('Delete this review?') && deleteRevMutation.mutate(r._id)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 shrink-0"
                    aria-label="Delete review"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
