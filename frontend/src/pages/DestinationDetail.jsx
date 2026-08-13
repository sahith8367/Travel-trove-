import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import AIAssistantWidget from '../components/AIAssistantWidget.jsx';
import {
  MapPin, Star, Calendar, Users, Package2, Copy, Heart,
  Hotel, UtensilsCrossed, X, Loader2, ChevronLeft, Sparkles, CheckCircle2,
} from 'lucide-react';

// ── Booking Modal ────────────────────────────────────────────────────────────
function BookingModal({ pkg, destinationId, onClose }) {
  const { user } = useAuth();
  const [step, setStep]       = useState('form');
  const [errMsg, setErrMsg]   = useState('');
  const [bookingInfo, setBookingInfo] = useState(null);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { numTravelers: 1 },
  });

  const numTravelers = Number(watch('numTravelers') || 1);
  const total = pkg.price * numTravelers;

  const loadRazorpay = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload  = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });

  const onSubmit = async ({ travelStartDate, travelEndDate, numTravelers }) => {
    setStep('processing');
    try {
      const { data: bData } = await api.post('/bookings', {
        packageId: pkg._id,
        destinationId,
        travelStartDate,
        travelEndDate,
        numTravelers: Number(numTravelers),
      });
      const booking = bData.data;

      const { data: oData } = await api.post(`/bookings/${booking._id}/create-payment`);
      const orderInfo = oData.data;
      setBookingInfo({ booking, orderInfo });

      const ok = await loadRazorpay();
      if (!ok) throw new Error('Failed to load Razorpay SDK.');

      const rzp = new window.Razorpay({
        key:         orderInfo.keyId,
        amount:      orderInfo.amountInPaise,
        currency:    orderInfo.currency,
        name:        'TravelTrove',
        description: `${pkg.title}`,
        order_id:    orderInfo.orderId,
        prefill:     { name: user?.name, email: user?.email },
        theme:       { color: '#1b6d82' },
        handler: () => { setStep('done'); },
        modal: { ondismiss: () => setStep('form') },
      });
      rzp.open();
    } catch (err) {
      setErrMsg(err.response?.data?.message || err.message || 'Booking failed.');
      setStep('error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">Book — {pkg.title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 transition-colors">
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <div className="px-6 py-5">
          {step === 'form' && (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-xs">Start Date</label>
                  <input type="date" className="input-sm"
                    {...register('travelStartDate', { required: 'Required' })} />
                  {errors.travelStartDate && <p className="field-error">{errors.travelStartDate.message}</p>}
                </div>
                <div>
                  <label className="label-xs">End Date</label>
                  <input type="date" className="input-sm"
                    {...register('travelEndDate', { required: 'Required' })} />
                  {errors.travelEndDate && <p className="field-error">{errors.travelEndDate.message}</p>}
                </div>
              </div>
              <div>
                <label className="label-xs">Travellers</label>
                <input type="number" min="1" max="20" className="input-sm"
                  {...register('numTravelers', { required: true, min: 1 })} />
              </div>
              <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">₹{pkg.price.toLocaleString()} × {numTravelers} traveller{numTravelers > 1 ? 's' : ''}</span>
                  <span className="font-bold text-accent-600 text-base">₹{total.toLocaleString()}</span>
                </div>
              </div>
              <button type="submit" className="btn-primary w-full">
                Proceed to Payment
              </button>
            </form>
          )}

          {step === 'processing' && (
            <div className="flex flex-col items-center py-10 gap-3 text-slate-600">
              <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
              <p className="text-sm">Creating your booking…</p>
            </div>
          )}

          {step === 'done' && (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                <CheckCircle2 className="h-7 w-7 text-emerald-600" />
              </div>
              <p className="font-bold text-slate-900">Payment submitted!</p>
              <p className="mt-1 text-sm text-slate-500">
                Confirmation happens via webhook — check{' '}
                <Link to="/bookings" className="text-brand-600 hover:underline font-medium" onClick={onClose}>
                  My Bookings
                </Link>{' '}
                shortly.
              </p>
              <button onClick={onClose} className="btn-secondary mt-4 btn-sm">Close</button>
            </div>
          )}

          {step === 'error' && (
            <div className="py-6 text-center">
              <p className="font-semibold text-rose-600 mb-1">Something went wrong</p>
              <p className="text-sm text-slate-500 mb-4">{errMsg}</p>
              <button onClick={() => setStep('form')} className="btn-secondary btn-sm">Try again</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Star rating display ───────────────────────────────────────────────────────
function Stars({ rating }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map((s) => (
        <Star key={s} className={`h-3.5 w-3.5 ${s <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}`} />
      ))}
    </span>
  );
}

const TABS = ['Packages', 'Itineraries', 'Places', 'Reviews'];

export default function DestinationDetail() {
  const { id }     = useParams();
  const { user }   = useAuth();
  const qc         = useQueryClient();
  const [tab, setTab] = useState('Packages');
  const [bookingPkg, setBookingPkg] = useState(null);
  const [placeType, setPlaceType]   = useState('');
  const [aiSummary, setAiSummary]   = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const { data: destData, isPending: destLoading } = useQuery({
    queryKey: ['destination', id],
    queryFn:  () => api.get(`/destinations/${id}`).then((r) => r.data.data),
  });

  const destination     = destData;
  const packages        = destData?.packages        ?? [];
  const publicItiners   = destData?.publicItineraries ?? [];

  const { data: placesData } = useQuery({
    queryKey: ['places', id, placeType],
    queryFn:  () => api.get('/places/destination/' + id, { params: placeType ? { type: placeType } : {} }).then((r) => r.data.data),
    enabled: tab === 'Places',
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', 'destination', id],
    queryFn:  () => api.get('/reviews', { params: { targetType: 'destination', targetId: id, limit: 20 } }).then((r) => r.data),
    enabled: tab === 'Reviews',
  });

  const cloneMutation = useMutation({
    mutationFn: (itinId) => api.post(`/itineraries/${itinId}/clone`).then((r) => r.data),
    onSuccess: () => { alert(`Cloned! View it in My Itineraries.`); },
  });

  const { register: regRev, handleSubmit: submitRev, reset: resetRev, formState: { isSubmitting: revSubmitting } } = useForm({ defaultValues: { rating: 5, text: '' } });
  const reviewMutation = useMutation({
    mutationFn: (body) => api.post('/reviews', body).then((r) => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reviews', 'destination', id] }); resetRev({ rating: 5, text: '' }); },
  });

  const handleAiSummary = async () => {
    setSummaryLoading(true);
    try {
      const { data } = await api.post('/ai/summarize-reviews', { targetType: 'destination', targetId: id });
      setAiSummary(data);
    } catch (err) {
      setAiSummary({ error: err.response?.data?.message || 'Failed to summarize.' });
    } finally {
      setSummaryLoading(false);
    }
  };

  if (destLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!destination) return <p className="text-center py-20 text-slate-500">Destination not found.</p>;

  return (
    <div>
      {bookingPkg && (
        <BookingModal pkg={bookingPkg} destinationId={id} onClose={() => setBookingPkg(null)} />
      )}

      {/* Back */}
      <Link to="/" className="mb-4 flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        <ChevronLeft className="h-4 w-4" /> All Destinations
      </Link>

      {/* Hero */}
      <div className="mb-6 overflow-hidden rounded-2xl shadow-md">
        <div className="relative h-60 bg-gradient-to-br from-brand-200 to-brand-400 sm:h-80">
          {destination.images?.[0] && (
            <img src={destination.images[0]} alt={destination.name}
              className="h-full w-full object-cover"
              onError={(e) => { e.target.style.display='none'; }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 p-6 text-white">
            <h1 className="text-3xl font-extrabold tracking-tight">{destination.name}</h1>
            <p className="flex items-center gap-1.5 text-sm text-white/80 mt-1">
              <MapPin className="h-4 w-4" />{destination.country}
            </p>
          </div>
        </div>
      </div>

      {/* Meta badges */}
      <div className="mb-5 flex flex-wrap gap-2">
        {destination.avgBudgetPerDay && (
          <span className="badge bg-accent-50 text-accent-700 ring-1 ring-accent-200/80 text-sm px-3 py-1">
            ₹{destination.avgBudgetPerDay.toLocaleString()}/day
          </span>
        )}
        {destination.bestSeasons?.map((s) => (
          <span key={s} className="badge-warning gap-1 px-3 py-1">
            <Calendar className="h-3 w-3" />{s}
          </span>
        ))}
        {destination.tags?.map((t) => (
          <span key={t} className="badge-muted px-3 py-1">{t}</span>
        ))}
      </div>

      {destination.description && (
        <p className="mb-6 text-slate-600 max-w-2xl leading-relaxed">{destination.description}</p>
      )}

      {/* Tabs */}
      <div className="mb-6">
        <div className="tab-nav w-fit">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`tab-btn ${tab === t ? 'tab-active' : ''}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ── PACKAGES ── */}
      {tab === 'Packages' && (
        <div className="space-y-4">
          {packages.length === 0 ? (
            <div className="empty-state">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                <Package2 className="h-7 w-7 text-slate-400" />
              </div>
              <p className="font-semibold text-slate-700">No packages available</p>
              <p className="mt-1 text-sm text-slate-500">Check back soon for travel packages.</p>
            </div>
          ) : (
            packages.map((pkg) => (
              <div key={pkg._id} className="card overflow-hidden">
                <div className="flex gap-0">
                  <div className="w-1 shrink-0 bg-brand-600 rounded-l-2xl" />
                  <div className="flex flex-1 gap-4 p-5">
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-slate-900">{pkg.title}</h3>
                          <p className="mt-0.5 text-xs text-slate-500">{pkg.durationDays} day{pkg.durationDays !== 1 ? 's' : ''}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs text-slate-500">from</p>
                          <p className="text-xl font-extrabold text-accent-600">₹{pkg.price?.toLocaleString()}</p>
                        </div>
                      </div>
                      {pkg.inclusions?.length > 0 && (
                        <ul className="mt-3 space-y-1">
                          {pkg.inclusions.slice(0, 4).map((inc, i) => (
                            <li key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
                              <CheckCircle2 className="h-3.5 w-3.5 text-brand-500 shrink-0" /> {inc}
                            </li>
                          ))}
                          {pkg.inclusions.length > 4 && (
                            <li className="text-xs text-slate-400 pl-5">+{pkg.inclusions.length - 4} more inclusions</li>
                          )}
                        </ul>
                      )}
                    </div>
                    {user && (
                      <div className="flex shrink-0 items-end">
                        <button
                          onClick={() => setBookingPkg(pkg)}
                          className="btn-primary btn-sm"
                        >
                          Book Now
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          {!user && packages.length > 0 && (
            <p className="text-sm text-slate-500">
              <Link to="/login" className="font-medium text-brand-600 hover:underline">Sign in</Link> to book a package.
            </p>
          )}
        </div>
      )}

      {/* ── ITINERARIES ── */}
      {tab === 'Itineraries' && (
        <div className="space-y-3">
          {user && (
            <Link
              to={`/itineraries/new?destinationId=${id}`}
              className="btn-secondary gap-2 w-fit"
            >
              + Create your own itinerary
            </Link>
          )}
          {publicItiners.length === 0 ? (
            <div className="empty-state mt-4">
              <p className="font-semibold text-slate-700">No public itineraries yet</p>
              <p className="mt-1 text-sm text-slate-500">Be the first to share an itinerary for this destination.</p>
            </div>
          ) : (
            publicItiners.map((itin) => (
              <div key={itin._id} className="card-hover flex items-center justify-between gap-4 p-4">
                <div>
                  <Link to={`/itineraries/${itin._id}`} className="font-medium text-slate-900 hover:text-brand-700 transition-colors">
                    {itin.title}
                  </Link>
                  <p className="text-xs text-slate-500 mt-0.5">
                    by {itin.ownerId?.name} · ♥ {itin.favoritesCount}
                  </p>
                </div>
                {user && (
                  <button
                    onClick={() => cloneMutation.mutate(itin._id)}
                    disabled={cloneMutation.isPending}
                    className="btn-secondary btn-sm gap-1.5 shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5" /> Clone
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* ── PLACES ── */}
      {tab === 'Places' && (
        <div>
          <div className="mb-4 flex gap-2">
            {['', 'hotel', 'restaurant'].map((t) => (
              <button
                key={t}
                onClick={() => setPlaceType(t)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  placeType === t
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t === '' ? 'All' : t === 'hotel' ? '🏨 Hotels' : '🍽 Restaurants'}
              </button>
            ))}
          </div>
          {(placesData ?? []).length === 0 ? (
            <div className="empty-state">
              <p className="font-semibold text-slate-700">No places found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(placesData ?? []).map((place) => (
                <div key={place._id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${place.type === 'hotel' ? 'bg-brand-50' : 'bg-accent-50'}`}>
                      {place.type === 'hotel'
                        ? <Hotel className="h-4 w-4 text-brand-600" />
                        : <UtensilsCrossed className="h-4 w-4 text-accent-600" />
                      }
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{place.name}</p>
                      {place.address && <p className="text-xs text-slate-500 mt-0.5">{place.address}</p>}
                      {place.avgRating && (
                        <div className="mt-1.5 flex items-center gap-1">
                          <Stars rating={place.avgRating} />
                          <span className="text-xs text-slate-500">{place.avgRating}</span>
                        </div>
                      )}
                      {place.priceRange && (
                        <p className="mt-1 text-xs font-semibold text-accent-600">{place.priceRange}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── REVIEWS ── */}
      {tab === 'Reviews' && (
        <div className="space-y-5">
          {/* AI Summary */}
          <div className="card border-brand-200 p-4 bg-gradient-to-br from-brand-50 to-white">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-100">
                  <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                </div>
                <span className="text-sm font-semibold text-brand-800">AI Summary</span>
              </div>
              {!aiSummary && (
                <button
                  onClick={handleAiSummary}
                  disabled={summaryLoading}
                  className="btn-primary btn-sm gap-1.5"
                >
                  {summaryLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Summarize Reviews
                </button>
              )}
            </div>
            {aiSummary ? (
              aiSummary.error ? (
                <p className="text-sm text-rose-600">{aiSummary.error}</p>
              ) : aiSummary.data === null ? (
                <p className="text-sm text-slate-600">{aiSummary.meta?.message}</p>
              ) : (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`badge ${
                      aiSummary.data.sentiment === 'positive' ? 'badge-success'
                      : aiSummary.data.sentiment === 'negative' ? 'badge-danger'
                      : 'badge-warning'
                    }`}>
                      {aiSummary.data.sentiment}
                    </span>
                    {aiSummary.meta?.fromCache && <span className="text-xs text-slate-400">cached</span>}
                  </div>
                  <ul className="space-y-1.5">
                    {aiSummary.data.takeaways?.map((t, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />{t}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            ) : (
              <p className="text-sm text-slate-500">Click to generate an AI summary from all reviews.</p>
            )}
          </div>

          {/* Stats */}
          {reviewsData && (
            <div className="flex items-center gap-3">
              <span className="text-4xl font-extrabold text-slate-900">{reviewsData.avgRating ?? '—'}</span>
              {reviewsData.avgRating && <Stars rating={reviewsData.avgRating} />}
              <span className="text-sm text-slate-500">{reviewsData.totalReviews} review{reviewsData.totalReviews !== 1 ? 's' : ''}</span>
            </div>
          )}

          {/* Write review */}
          {user && (
            <form
              onSubmit={submitRev(async ({ rating, text }) => {
                await reviewMutation.mutateAsync({ targetType: 'destination', targetId: id, rating: Number(rating), text });
              })}
              className="card p-5 space-y-3"
            >
              <p className="text-sm font-semibold text-slate-800">Write a review</p>
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-slate-500">Rating</label>
                <select className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none" {...regRev('rating')}>
                  {[5,4,3,2,1].map((n) => <option key={n} value={n}>{n} ★</option>)}
                </select>
              </div>
              <textarea
                className="input resize-none"
                rows={3} placeholder="Share your experience…"
                {...regRev('text')}
              />
              {reviewMutation.isSuccess && <p className="text-xs text-emerald-600 font-medium">Review submitted!</p>}
              {reviewMutation.isError && <p className="text-xs text-rose-600">{reviewMutation.error?.response?.data?.message}</p>}
              <button type="submit" disabled={revSubmitting} className="btn-primary btn-sm">
                {revSubmitting ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Submitting…</> : 'Submit Review'}
              </button>
            </form>
          )}

          {/* List */}
          <div className="space-y-3">
            {(reviewsData?.data ?? []).length === 0 && tab === 'Reviews' && !user && (
              <div className="empty-state">
                <p className="font-semibold text-slate-700">No reviews yet</p>
                <p className="mt-1 text-sm text-slate-500">
                  <Link to="/login" className="text-brand-600 hover:underline font-medium">Sign in</Link> to leave the first review.
                </p>
              </div>
            )}
            {(reviewsData?.data ?? []).map((rev) => (
              <div key={rev._id} className="card p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                      {(rev.userId?.name ?? '?')[0].toUpperCase()}
                    </div>
                    <span className="text-sm font-medium text-slate-800">{rev.userId?.name ?? 'Anonymous'}</span>
                    <Stars rating={rev.rating} />
                  </div>
                  <span className="text-xs text-slate-400">{new Date(rev.createdAt).toLocaleDateString()}</span>
                </div>
                {rev.text && <p className="text-sm text-slate-700">{rev.text}</p>}
                <p className="mt-2 text-xs text-slate-400">👍 {rev.helpfulVotes} found helpful</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <AIAssistantWidget destinationId={id} />
    </div>
  );
}
