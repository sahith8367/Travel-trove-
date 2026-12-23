import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin, Calendar, Copy, Heart, Share2, Compass,
  Hotel, UtensilsCrossed, Loader2, ChevronLeft, UserPlus, UserCheck,
} from 'lucide-react';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import StarRating from '../components/StarRating.jsx';
import DestinationOverview from '../components/destination/DestinationOverview.jsx';
import DestinationReviews from '../components/destination/DestinationReviews.jsx';

const TABS = ['Overview', 'Itineraries', 'Places', 'Reviews'];

export default function DestinationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState('Overview');
  const [placeType, setPlaceType] = useState('');
  const [notice, setNotice] = useState('');
  const [loginPrompt, setLoginPrompt] = useState('');

  const { data: destination, isPending: destLoading, isError: destError } = useQuery({
    queryKey: ['destination', id],
    queryFn: () => api.get(`/destinations/${id}`).then((r) => r.data.data),
    retry: false,
  });

  const { data: favGuides } = useQuery({
    queryKey: ['destinations', 'favorites'],
    queryFn: () => api.get('/destinations/favorites').then((r) => r.data.data ?? []),
    enabled: !!user,
  });

  const { data: placesData } = useQuery({
    queryKey: ['places', id, placeType],
    queryFn: () =>
      api
        .get('/places/destination/' + id, { params: placeType ? { type: placeType } : {} })
        .then((r) => r.data.data),
    enabled: tab === 'Places' || tab === 'Overview',
  });

  const isGuideFav = !!user && !!favGuides?.some((g) => g._id === id);

  const favGuideMutation = useMutation({
    mutationFn: () => api.post(`/destinations/${id}/favorite`).then((r) => r.data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['destinations', 'favorites'] });
      setNotice(res.favorited ? 'Guide saved to favourites.' : 'Guide removed from favourites.');
      setTimeout(() => setNotice(''), 3000);
    },
  });

  const cloneMutation = useMutation({
    mutationFn: (itinId) => api.post(`/itineraries/${itinId}/clone`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review', 'destination', id] });
      setNotice('Itinerary cloned! View it in your Profile or Itineraries. You can now review this guide.');
      setTimeout(() => setNotice(''), 4000);
    },
  });

  const followMutation = useMutation({
    mutationFn: (itinId) => api.post(`/itineraries/${itinId}/follow`).then((r) => r.data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['destination', id] });
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review', 'destination', id] });
      setNotice(res.message || (res.isFollowing ? 'Following itinerary.' : 'Unfollowed itinerary.'));
      setTimeout(() => setNotice(''), 3500);
    },
  });

  const handleFollowItinerary = (itinId) => {
    if (!user) {
      setLoginPrompt('Please log in to follow itineraries and review this guide.');
      return;
    }
    setLoginPrompt('');
    followMutation.mutate(itinId);
  };

  const handleSaveGuide = () => {
    if (!user) {
      setLoginPrompt('Please log in to save favourite guides.');
      return;
    }
    setLoginPrompt('');
    favGuideMutation.mutate();
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: destination?.name, text: `Check out ${destination?.name} on Traveltrove!`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setNotice('Guide link copied to clipboard!');
        setTimeout(() => setNotice(''), 3000);
      }
    } catch {
      setNotice('Share link ready: ' + url);
      setTimeout(() => setNotice(''), 4000);
    }
  };

  if (destLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (destError || !destination) {
    return (
      <div className="card border-rose-200 bg-rose-50 p-10 text-center" role="alert">
        <p className="font-bold text-rose-700 text-lg">This guide is unavailable.</p>
        <p className="mt-1 text-sm text-rose-600">
          The destination guide you requested could not be found or is temporarily unavailable.
        </p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">
          ← Back to Guides
        </Link>
      </div>
    );
  }

  const publicItiners = destination.publicItineraries ?? [];

  return (
    <div>
      <Link to="/" className="mb-4 flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> All Destinations
      </Link>

      {/* Hero banner */}
      <div className="mb-6 overflow-hidden rounded-2xl shadow-md">
        <div className="relative h-60 bg-gradient-to-br from-brand-200 to-brand-400 sm:h-80">
          {destination.images?.[0] && (
            <img
              src={destination.images[0]}
              alt={destination.name}
              className="h-full w-full object-cover"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 p-6 text-white">
            <h1 className="text-3xl font-extrabold tracking-tight">{destination.name}</h1>
            <p className="flex items-center gap-1.5 text-sm text-white/80 mt-1">
              <MapPin className="h-4 w-4" aria-hidden="true" />{destination.country}
            </p>
          </div>
        </div>
      </div>

      {/* Meta badges & actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {destination.avgBudgetPerDay && (
            <span className="badge bg-accent-50 text-accent-700 ring-1 ring-accent-200/80 text-sm px-3 py-1">
              ₹{destination.avgBudgetPerDay.toLocaleString()}/day
            </span>
          )}
          {destination.bestSeasons?.map((s) => (
            <span key={s} className="badge-warning gap-1 px-3 py-1">
              <Calendar className="h-3 w-3" aria-hidden="true" />{s}
            </span>
          ))}
          {destination.tags?.map((t) => (
            <span key={t} className="badge-muted px-3 py-1">{t}</span>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleSaveGuide}
            disabled={favGuideMutation.isPending}
            className={`btn-secondary btn-sm gap-1.5 ${isGuideFav ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100' : ''}`}
          >
            <Heart className={`h-3.5 w-3.5 ${isGuideFav ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
            {isGuideFav ? 'Saved' : 'Save Guide'}
          </button>
          <button onClick={handleShare} className="btn-secondary btn-sm gap-1.5">
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share
          </button>
          <Link to={`/itineraries/new?destinationId=${id}`} className="btn-primary btn-sm">
            Plan Trip Here
          </Link>
        </div>
      </div>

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

      {destination.description && (
        <p className="mb-6 text-slate-600 max-w-3xl leading-relaxed">{destination.description}</p>
      )}

      {/* Tabs */}
      <div className="mb-6 overflow-x-auto">
        <div className="tab-nav w-fit" role="tablist" aria-label="Destination guide sections">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`tab-btn whitespace-nowrap ${tab === t ? 'tab-active' : ''}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'Overview' && <DestinationOverview destination={destination} />}

      {tab === 'Itineraries' && (
        <div className="space-y-3">
          {user && (
            <Link to={`/itineraries/new?destinationId=${id}`} className="btn-secondary gap-2 w-fit">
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
                    by {itin.ownerId?.name} · ♥ {itin.favoritesCount} · {itin.followersCount ?? 0} follower{(itin.followersCount ?? 0) !== 1 ? 's' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleFollowItinerary(itin._id)}
                    disabled={followMutation.isPending && followMutation.variables === itin._id}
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
                  {user && (
                    <button
                      onClick={() => cloneMutation.mutate(itin._id)}
                      disabled={cloneMutation.isPending}
                      className="btn-secondary btn-sm gap-1.5"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Clone
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'Places' && (
        <div>
          <div className="mb-4 flex gap-2 flex-wrap">
            {['', 'hotel', 'restaurant', 'activity'].map((t) => (
              <button
                key={t}
                onClick={() => setPlaceType(t)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  placeType === t
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t === '' ? 'All' : t === 'hotel' ? 'Lodging' : t === 'restaurant' ? 'Dining' : 'Activities'}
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
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      place.type === 'hotel' ? 'bg-brand-50' : place.type === 'activity' ? 'bg-emerald-50' : 'bg-accent-50'
                    }`}>
                      {place.type === 'hotel'
                        ? <Hotel className="h-4 w-4 text-brand-600" aria-hidden="true" />
                        : place.type === 'activity'
                        ? <Compass className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                        : <UtensilsCrossed className="h-4 w-4 text-accent-600" aria-hidden="true" />
                      }
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{place.name}</p>
                      <p className="text-xs capitalize text-slate-400">
                        {place.type === 'hotel' ? 'Lodging' : place.type === 'restaurant' ? 'Dining' : 'Activity'}
                      </p>
                      {place.description && <p className="text-xs text-slate-600 mt-1">{place.description}</p>}
                      {(place.avgRating ?? place.rating) && (
                        <div className="mt-1.5 flex items-center gap-1">
                          <StarRating rating={place.avgRating ?? place.rating} />
                          <span className="text-xs text-slate-500">{place.avgRating ?? place.rating}</span>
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

      {tab === 'Reviews' && (
        <DestinationReviews
          destinationId={id}
          destinationName={destination.name}
          onGoToItineraries={() => setTab('Itineraries')}
        />
      )}
    </div>
  );
}
