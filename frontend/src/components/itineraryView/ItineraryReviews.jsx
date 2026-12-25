import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { useTargetReviews, useSubmitReviewMutation } from '../../hooks/useReviews.js';
import { extractApiError } from '../../utils/format.js';
import { formatShortDate } from '../../utils/date.js';
import StarRating from '../common/StarRating.jsx';
import Avatar from '../common/Avatar.jsx';

export default function ItineraryReviews({ itineraryId, destinationName, user }) {
  const [locFilter, setLocFilter] = useState('');
  const [actFilter, setActFilter] = useState('');

  const { data: reviewsData } = useTargetReviews({
    targetType: 'itinerary',
    targetId: itineraryId,
    location: locFilter,
    activity: actFilter,
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { rating: 5, text: '', location: '', activity: '' },
  });

  const reviewMutation = useSubmitReviewMutation('itinerary', itineraryId, () => {
    reset({ rating: 5, text: '', location: '', activity: '' });
  });

  return (
    <section aria-labelledby="itin-reviews-heading" className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 id="itin-reviews-heading" className="text-xl font-bold text-slate-900">Reviews & Ratings</h2>
        {reviewsData && (
          <div className="flex items-center gap-2">
            <span className="text-2xl font-extrabold text-slate-900">{reviewsData.avgRating ?? '—'}</span>
            {reviewsData.avgRating && <StarRating rating={reviewsData.avgRating} />}
            <span className="text-xs text-slate-500">
              ({reviewsData.totalReviews} review{reviewsData.totalReviews !== 1 ? 's' : ''})
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          aria-label="Filter itinerary reviews by location"
          className="input-sm"
          placeholder="Filter by location…"
          value={locFilter}
          onChange={(e) => setLocFilter(e.target.value)}
        />
        <input
          aria-label="Filter itinerary reviews by activity"
          className="input-sm"
          placeholder="Filter by activity…"
          value={actFilter}
          onChange={(e) => setActFilter(e.target.value)}
        />
      </div>

      {user ? (
        <form
          onSubmit={handleSubmit(async ({ rating, text, location, activity }) => {
            await reviewMutation.mutateAsync({
              targetType: 'itinerary',
              targetId: itineraryId,
              rating: Number(rating),
              text,
              location: location || destinationName || '',
              activity,
            });
          })}
          className="card p-5 space-y-3"
        >
          <p className="text-sm font-semibold text-slate-800">Rate & review this itinerary</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="label-xs">Rating</label>
              <select className="input-sm" {...register('rating')}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
              </select>
            </div>
            <div>
              <label className="label-xs">Location</label>
              <input className="input-sm" placeholder={destinationName || 'Location'} {...register('location')} />
            </div>
            <div>
              <label className="label-xs">Activity</label>
              <input className="input-sm" placeholder="e.g. Kayaking" {...register('activity')} />
            </div>
          </div>
          <textarea className="input resize-none" rows={3} placeholder="Share tips about this itinerary…" {...register('text')} />
          {reviewMutation.isSuccess && <p className="text-xs text-emerald-600 font-medium">Review submitted!</p>}
          {reviewMutation.isError && <p className="text-xs text-rose-600">{extractApiError(reviewMutation.error)}</p>}
          <button type="submit" disabled={isSubmitting} className="btn-primary btn-sm">
            {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Submit Review'}
          </button>
        </form>
      ) : (
        <div className="card border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Please log in to rate or review this itinerary.{' '}
          <Link to="/login" className="font-semibold text-brand-700 underline">Log in</Link>
        </div>
      )}

      <div className="space-y-3">
        {(reviewsData?.data ?? []).length === 0 ? (
          <div className="empty-state py-10">
            <p className="font-semibold text-slate-700">No results found</p>
            <p className="mt-1 text-sm text-slate-500">Be the first to review this itinerary.</p>
          </div>
        ) : (
          reviewsData.data.map((rev) => (
            <div key={rev._id} className="card p-4">
              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Avatar src={rev.userId?.avatarUrl} name={rev.userId?.name} size="sm" />
                  <span className="text-sm font-medium text-slate-800">{rev.userId?.name ?? 'Anonymous'}</span>
                  <StarRating rating={rev.rating} />
                  {rev.location && <span className="badge-muted">{rev.location}</span>}
                  {rev.activity && <span className="badge-brand">{rev.activity}</span>}
                </div>
                <span className="text-xs text-slate-400">{formatShortDate(rev.createdAt)}</span>
              </div>
              {rev.text && <p className="text-sm text-slate-700">{rev.text}</p>}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
