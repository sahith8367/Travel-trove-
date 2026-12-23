import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star, Loader2 } from 'lucide-react';
import { api } from '../../api/axiosInstance.js';

export default function ReviewsTab() {
  const [revType, setRevType] = useState('');
  const [revLoc, setRevLoc] = useState('');
  const [revAct, setRevAct] = useState('');

  const { data: reviewsData, isPending } = useQuery({
    queryKey: ['admin', 'reviews', revType, revLoc, revAct],
    queryFn: () =>
      api
        .get('/reviews/all', {
          params: {
            ...(revType ? { targetType: revType } : {}),
            ...(revLoc.trim() ? { location: revLoc.trim() } : {}),
            ...(revAct.trim() ? { activity: revAct.trim() } : {}),
          },
        })
        .then((r) => r.data),
  });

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

      <div className="grid gap-2 sm:grid-cols-3">
        <select aria-label="Filter reviews by type" className="input" value={revType} onChange={(e) => setRevType(e.target.value)}>
          <option value="">All types</option>
          <option value="destination">Destination guides</option>
          <option value="itinerary">Itineraries</option>
          <option value="package">Packages</option>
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
                <span className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
              {r.text && <p className="mt-1.5 text-sm text-slate-700">{r.text}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
