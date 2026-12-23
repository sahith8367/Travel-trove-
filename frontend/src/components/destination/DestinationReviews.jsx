import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Loader2, Lock } from 'lucide-react';
import { api } from '../../api/axiosInstance.js';
import { useAuth } from '../../context/AuthContext.jsx';
import StarRating from '../StarRating.jsx';

const ELIGIBILITY_BADGE = {
  admin: 'Admin access',
  itinerary_owner: 'Unlocked — you created an itinerary for this guide',
  itinerary_cloned: 'Unlocked — you cloned an itinerary for this guide',
  group_member: 'Unlocked — member of a travel group for this destination',
  itinerary_follower: 'Unlocked — you follow an itinerary for this destination',
};

export default function DestinationReviews({ destinationId, destinationName, onGoToItineraries }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [locationFilter, setLocationFilter] = useState('');
  const [activityFilter, setActivityFilter] = useState('');

  const { data: eligibility, isPending: eligibilityLoading } = useQuery({
    queryKey: ['reviews', 'can-review', 'destination', destinationId, user?._id ?? 'anon'],
    queryFn: () =>
      api
        .get('/reviews/can-review', {
          params: { targetType: 'destination', targetId: destinationId },
        })
        .then((r) => r.data),
    enabled: Boolean(user),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', 'destination', destinationId, locationFilter, activityFilter],
    queryFn: () =>
      api
        .get('/reviews', {
          params: {
            targetType: 'destination',
            targetId: destinationId,
            limit: 30,
            ...(locationFilter.trim() ? { location: locationFilter.trim() } : {}),
            ...(activityFilter.trim() ? { activity: activityFilter.trim() } : {}),
          },
        })
        .then((r) => r.data),
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { rating: 5, text: '', location: '', activity: '' },
  });

  const reviewMutation = useMutation({
    mutationFn: (body) => api.post('/reviews', body).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews', 'destination', destinationId] });
      reset({ rating: 5, text: '', location: '', activity: '' });
    },
  });

  return (
    <div className="space-y-5">
      {reviewsData && (
        <div className="flex items-center gap-3">
          <span className="text-4xl font-extrabold text-slate-900">{reviewsData.avgRating ?? '—'}</span>
          {reviewsData.avgRating && <StarRating rating={reviewsData.avgRating} />}
          <span className="text-sm text-slate-500">
            {reviewsData.totalReviews} review{reviewsData.totalReviews !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          aria-label="Filter reviews by location"
          className="input-sm"
          placeholder={`Filter by location (e.g. ${destinationName})…`}
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
        />
        <input
          aria-label="Filter reviews by activity"
          className="input-sm"
          placeholder="Filter by activity (e.g. snorkelling)…"
          value={activityFilter}
          onChange={(e) => setActivityFilter(e.target.value)}
        />
      </div>

      {!user ? (
        <div className="card border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Please log in to write a review or rate this guide.{' '}
          <Link to="/login" className="font-semibold text-brand-700 underline">Log in</Link>
        </div>
      ) : eligibilityLoading ? (
        <div className="card flex items-center gap-2 p-4 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden="true" />
          Checking review eligibility…
        </div>
      ) : eligibility?.canReview ? (
        <form
          onSubmit={handleSubmit(async ({ rating, text, location, activity }) => {
            await reviewMutation.mutateAsync({
              targetType: 'destination',
              targetId: destinationId,
              rating: Number(rating),
              text,
              location: location || destinationName,
              activity,
            });
          })}
          className="card p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm font-semibold text-slate-800">Write a review</p>
            {ELIGIBILITY_BADGE[eligibility.reason] && (
              <span className="badge-brand text-[11px]">{ELIGIBILITY_BADGE[eligibility.reason]}</span>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="label-xs">Rating</label>
              <select className="input-sm" {...register('rating')}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
              </select>
            </div>
            <div>
              <label className="label-xs">Location</label>
              <input className="input-sm" placeholder={destinationName} {...register('location')} />
            </div>
            <div>
              <label className="label-xs">Activity</label>
              <input className="input-sm" placeholder="e.g. Hiking" {...register('activity')} />
            </div>
          </div>
          <textarea
            aria-label="Review text"
            className="input resize-none"
            rows={3}
            placeholder="Share your experience…"
            {...register('text')}
          />
          {reviewMutation.isSuccess && <p className="text-xs text-emerald-600 font-medium">Review submitted!</p>}
          {reviewMutation.isError && (
            <p role="alert" className="text-xs text-rose-600">{reviewMutation.error?.response?.data?.message}</p>
          )}
          <button type="submit" disabled={isSubmitting} className="btn-primary btn-sm">
            {isSubmitting ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Submitting…</> : 'Submit Review'}
          </button>
        </form>
      ) : (
        <div className="card border-brand-200 bg-brand-50/70 p-5 space-y-3" role="status">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-brand-900">Guide reviews are limited to eligible travellers</p>
              <p className="mt-1 text-xs text-brand-800 leading-relaxed">
                {eligibility?.message ||
                  'To review this destination guide, create an itinerary for it, join a travel group for this destination, or follow an itinerary for this destination.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/itineraries/new?destinationId=${destinationId}`} className="btn-primary btn-sm">
              Create Itinerary
            </Link>
            <Link to="/chat" className="btn-secondary btn-sm">
              Browse Travel Groups
            </Link>
            {onGoToItineraries && (
              <button type="button" onClick={onGoToItineraries} className="btn-secondary btn-sm">
                Follow an Itinerary
              </button>
            )}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {(reviewsData?.data ?? []).length === 0 && (
          <div className="empty-state">
            <p className="font-semibold text-slate-700">No results found</p>
            <p className="mt-1 text-sm text-slate-500">No reviews match your current filters.</p>
          </div>
        )}
        {(reviewsData?.data ?? []).map((rev) => (
          <div key={rev._id} className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {(rev.userId?.name ?? '?')[0].toUpperCase()}
                </div>
                <span className="text-sm font-medium text-slate-800">{rev.userId?.name ?? 'Anonymous'}</span>
                <StarRating rating={rev.rating} />
                {rev.location && <span className="badge-muted">{rev.location}</span>}
                {rev.activity && <span className="badge-brand">{rev.activity}</span>}
              </div>
              <span className="text-xs text-slate-400">{new Date(rev.createdAt).toLocaleDateString()}</span>
            </div>
            {rev.text && <p className="text-sm text-slate-700">{rev.text}</p>}
            <p className="mt-2 text-xs text-slate-400">👍 {rev.helpfulVotes} found helpful</p>
          </div>
        ))}
      </div>
    </div>
  );
}
