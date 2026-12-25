import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, Loader2, Edit2, Trash2 } from 'lucide-react';
import { useAllReviews } from '../../hooks/useReviews.js';
import { reviewService } from '../../services/reviewService.js';
import { adminService } from '../../services/adminService.js';
import { extractApiError } from '../../utils/format.js';
import { formatShortDate } from '../../utils/date.js';

export default function ReviewsTab({ onSuccess, onError }) {
  const qc = useQueryClient();
  const [revType, setRevType] = useState('');
  const [revLoc, setRevLoc] = useState('');
  const [revAct, setRevAct] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ rating: 5, text: '', location: '', activity: '' });

  const { data: reviewsData, isPending } = useAllReviews({
    targetType: revType,
    location: revLoc,
    activity: revAct,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    qc.invalidateQueries({ queryKey: ['reviews'] });
  };

  const updateMutation = useMutation({
    mutationFn: () => adminService.updateReview(editingId, { ...form, rating: Number(form.rating) }),
    onSuccess: (res) => {
      invalidate();
      setEditingId(null);
      onSuccess(res.message || 'Review updated.');
    },
    onError: (e) => onError(extractApiError(e, 'Could not update review.')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => reviewService.remove(id),
    onSuccess: () => {
      invalidate();
      if (editingId) setEditingId(null);
      onSuccess('Review deleted.');
    },
    onError: (e) => onError(extractApiError(e, 'Could not delete review.')),
  });

  const startEdit = (r) => {
    setEditingId(r._id);
    setForm({
      rating: r.rating ?? 5,
      text: r.text || '',
      location: r.location || '',
      activity: r.activity || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {reviewsData && (
        <div className="card p-4 flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Total Reviews</p>
            <p className="text-2xl font-extrabold text-slate-900">{reviewsData.totalReviews}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Average Rating</p>
            <p className="flex items-center gap-1.5 text-2xl font-extrabold text-slate-900">
              {reviewsData.avgRating ?? '—'}
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" aria-hidden="true" />
            </p>
          </div>
        </div>
      )}

      {editingId && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="card p-5 space-y-3 border-brand-200 bg-brand-50/30"
        >
          <h2 className="font-semibold text-slate-800">Edit Review</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            <select aria-label="Rating" className="input" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
            <input className="input" placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <input className="input" placeholder="Activity" value={form.activity} onChange={(e) => setForm({ ...form, activity: e.target.value })} />
          </div>
          <textarea rows={2} className="input resize-none" placeholder="Review text" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          <div className="flex gap-2">
            <button type="submit" disabled={updateMutation.isPending} className="btn-primary btn-sm">Save Review</button>
            <button type="button" onClick={() => setEditingId(null)} className="btn-secondary btn-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-2 sm:grid-cols-3">
        <select aria-label="Filter reviews by type" className="input" value={revType} onChange={(e) => setRevType(e.target.value)}>
          <option value="">All types</option>
          <option value="destination">Destination guides</option>
          <option value="itinerary">Itineraries</option>
        </select>
        <input aria-label="Filter reviews by location" className="input" placeholder="Filter by location…" value={revLoc} onChange={(e) => setRevLoc(e.target.value)} />
        <input aria-label="Filter reviews by activity" className="input" placeholder="Filter by activity…" value={revAct} onChange={(e) => setRevAct(e.target.value)} />
      </div>

      {isPending ? (
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      ) : (reviewsData?.data ?? []).length === 0 ? (
        <div className="empty-state py-10">
          <p className="font-semibold text-slate-700">No results found</p>
          <p className="mt-1 text-sm text-slate-500">No reviews match your current filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {reviewsData.data.map((r) => (
            <div key={r._id} className="card p-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900">{r.userId?.name ?? 'User'}</span>
                  <span className="badge-muted capitalize">{r.targetType}</span>
                  <span className="flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" /> {r.rating}/5
                  </span>
                  {r.location && <span className="badge-muted">{r.location}</span>}
                  {r.activity && <span className="badge-brand">{r.activity}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">{formatShortDate(r.createdAt)}</span>
                  <button type="button" onClick={() => startEdit(r)} className="btn-secondary btn-sm gap-1">
                    <Edit2 className="h-3 w-3" aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => confirm('Delete this review?') && deleteMutation.mutate(r._id)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    aria-label="Delete review"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              {r.text && <p className="mt-1.5 text-sm text-slate-700">{r.text}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
