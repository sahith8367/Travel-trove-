import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Heart, Copy, Edit2, ChevronLeft, Loader2, Clock, MapPin, Share2, Calendar, UserPlus, UserCheck } from 'lucide-react';
import StarRating from '../components/StarRating.jsx';

export default function ItineraryView() {
  const { id }   = useParams();
  const { user } = useAuth();
  const qc       = useQueryClient();
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  const [loginPrompt, setLoginPrompt] = useState('');
  const [locFilter, setLocFilter] = useState('');
  const [actFilter, setActFilter] = useState('');

  const { data, isPending, error } = useQuery({
    queryKey: ['itinerary', id],
    queryFn:  () => api.get(`/itineraries/${id}`).then((r) => r.data.data),
    retry: false,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', 'itinerary', id, locFilter, actFilter],
    queryFn:  () => api.get('/reviews', {
      params: {
        targetType: 'itinerary',
        targetId: id,
        ...(locFilter.trim() ? { location: locFilter.trim() } : {}),
        ...(actFilter.trim() ? { activity: actFilter.trim() } : {}),
      },
    }).then((r) => r.data),
    enabled: !!data,
  });

  const cloneMutation = useMutation({
    mutationFn: () => api.post(`/itineraries/${id}/clone`).then((r) => r.data),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      navigate(`/itineraries/${d.data._id}/edit`);
    },
  });

  const favoritesQuery = useQuery({
    queryKey: ['itineraries', 'favorites'],
    queryFn: () => api.get('/itineraries/favorites').then((r) => r.data.data ?? []),
    enabled: !!user,
  });

  const isFavorited = !!user && !!favoritesQuery.data?.some((item) => item._id === id);

  const favMutation = useMutation({
    mutationFn: () => api.post(`/itineraries/${id}/favorite`).then((r) => r.data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['itinerary', id] });
      qc.invalidateQueries({ queryKey: ['itineraries', 'favorites'] });
      setNotice(res.favorited ? 'Saved to favourites.' : 'Removed from favourites.');
      setTimeout(() => setNotice(''), 3000);
    },
  });

  const followMutation = useMutation({
    mutationFn: () => api.post(`/itineraries/${id}/follow`).then((r) => r.data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['itinerary', id] });
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['destination'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      setNotice(res.message || (res.isFollowing ? 'Following itinerary.' : 'Unfollowed itinerary.'));
      setTimeout(() => setNotice(''), 3500);
    },
  });

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: { rating: 5, text: '', location: '', activity: '' },
  });

  const reviewMutation = useMutation({
    mutationFn: (body) => api.post('/reviews', body).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews', 'itinerary', id] });
      reset({ rating: 5, text: '', location: '', activity: '' });
    },
  });

  const handleFavorite = () => {
    if (!user) {
      setLoginPrompt('Please log in to save favourite itineraries.');
      return;
    }
    setLoginPrompt('');
    favMutation.mutate();
  };

  const handleFollow = () => {
    if (!user) {
      setLoginPrompt('Please log in to follow itineraries and review destination guides.');
      return;
    }
    setLoginPrompt('');
    followMutation.mutate();
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: data?.title, text: `Check out this itinerary on Traveltrove!`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setNotice('Itinerary link copied to clipboard!');
        setTimeout(() => setNotice(''), 3000);
      }
    } catch {
      setNotice('Share link ready: ' + url);
      setTimeout(() => setNotice(''), 4000);
    }
  };

  if (isPending) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card border-rose-200 bg-rose-50 p-10 text-center" role="alert">
        <p className="font-bold text-rose-700 text-lg">Itinerary not found.</p>
        <p className="mt-1 text-sm text-rose-600">It may have been deleted.</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">← Back to Guides</Link>
      </div>
    );
  }

  const itin    = data;
  const ownerId = itin.ownerId?._id ?? itin.ownerId;
  const isOwner = user && (ownerId === user._id || user.role === 'admin');
  const canClone = ownerId !== user?._id;
  const coverImage = itin.image || itin.destinationId?.images?.[0] || '';

  return (
    <div>
      <Link to="/itineraries" className="mb-4 flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> My Itineraries
      </Link>

      {coverImage && (
        <div className="mb-6 h-56 overflow-hidden rounded-2xl bg-slate-100 shadow-md sm:h-72">
          <img
            src={coverImage}
            alt={itin.title}
            className="h-full w-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </div>
      )}

      {notice && (
        <div role="status" aria-live="polite" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          {notice}
        </div>
      )}
      {loginPrompt && (
        <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          {loginPrompt} <Link to="/login" className="font-semibold text-brand-700 underline">Log in</Link>
        </div>
      )}

      <div className="mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="page-heading">{itin.title}</h1>
            <div className="mt-2.5 flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Heart className="h-3 w-3" aria-hidden="true" /> {itin.favoritesCount} favorites
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <UserCheck className="h-3 w-3" aria-hidden="true" /> {itin.followersCount ?? 0} follower{(itin.followersCount ?? 0) !== 1 ? 's' : ''}
              </span>
              <span className="text-xs text-slate-500">
                {itin.days?.length} day{itin.days?.length !== 1 ? 's' : ''}
              </span>
              {itin.startDate && (
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {new Date(itin.startDate).toLocaleDateString()}
                  {itin.endDate ? ` – ${new Date(itin.endDate).toLocaleDateString()}` : ''}
                </span>
              )}
              {(itin.preferences ?? []).map((p) => (
                <span key={p} className="badge-brand">{p}</span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleFollow}
              disabled={followMutation.isPending}
              aria-pressed={Boolean(itin.isFollowing)}
              className={`btn-sm gap-1.5 ${
                itin.isFollowing
                  ? 'btn-secondary border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100'
                  : 'btn-primary'
              }`}
            >
              {itin.isFollowing
                ? <><UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> Following</>
                : <><UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Follow</>}
            </button>
            <button
              onClick={handleFavorite}
              disabled={favMutation.isPending}
              className={`btn-secondary btn-sm gap-1.5 ${
                isFavorited
                  ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
              {isFavorited ? 'Favorited' : 'Favorite'}
            </button>
            <button onClick={handleShare} className="btn-secondary btn-sm gap-1.5">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share
            </button>
            {canClone && user && (
              <button
                onClick={() => cloneMutation.mutate()}
                disabled={cloneMutation.isPending}
                className="btn-secondary btn-sm gap-1.5"
              >
                {cloneMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                Clone & Edit
              </button>
            )}
            {isOwner && (
              <Link to={`/itineraries/${id}/edit`} className="btn-primary btn-sm gap-1.5">
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Days */}
      <div className="space-y-6 mb-10">
        {itin.days?.map((day) => (
          <div key={day.dayNumber} className="card overflow-hidden">
            <div className="bg-gradient-to-r from-brand-700 to-brand-600 px-5 py-3.5 text-white">
              <h2 className="font-bold tracking-wide">Day {day.dayNumber}</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {day.activities?.length === 0 ? (
                <p className="px-5 py-4 text-sm text-slate-400 italic">No activities planned.</p>
              ) : (
                day.activities?.map((act, i) => (
                  <div key={i} className="flex gap-4 px-5 py-4">
                    {act.time && (
                      <div className="flex shrink-0 items-start gap-1 text-xs text-slate-400 mt-0.5 w-20">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {act.time}
                      </div>
                    )}
                    <div className="flex-1 border-l-2 border-brand-100 pl-4">
                      <p className="font-semibold text-slate-900">{act.title}</p>
                      {act.location && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3" aria-hidden="true" />{act.location}
                        </p>
                      )}
                      {act.notes && <p className="mt-1 text-sm text-slate-600">{act.notes}</p>}
                      {act.cost != null && (
                        <p className="mt-1.5 text-xs font-semibold text-accent-600">₹{act.cost.toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Reviews & Ratings */}
      <section aria-labelledby="itin-reviews-heading" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 id="itin-reviews-heading" className="text-xl font-bold text-slate-900">Reviews & Ratings</h2>
          {reviewsData && (
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{reviewsData.avgRating ?? '—'}</span>
              {reviewsData.avgRating && <StarRating rating={reviewsData.avgRating} />}
              <span className="text-xs text-slate-500">({reviewsData.totalReviews} review{reviewsData.totalReviews !== 1 ? 's' : ''})</span>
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
                targetId: id,
                rating: Number(rating),
                text,
                location: location || itin.destinationId?.name || '',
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
                  {[5,4,3,2,1].map((n) => <option key={n} value={n}>{n} ★</option>)}
                </select>
              </div>
              <div>
                <label className="label-xs">Location</label>
                <input className="input-sm" placeholder={itin.destinationId?.name || 'Location'} {...register('location')} />
              </div>
              <div>
                <label className="label-xs">Activity</label>
                <input className="input-sm" placeholder="e.g. Kayaking" {...register('activity')} />
              </div>
            </div>
            <textarea className="input resize-none" rows={3} placeholder="Share tips about this itinerary…" {...register('text')} />
            {reviewMutation.isSuccess && <p className="text-xs text-emerald-600 font-medium">Review submitted!</p>}
            {reviewMutation.isError && <p className="text-xs text-rose-600">{reviewMutation.error?.response?.data?.message}</p>}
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
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
