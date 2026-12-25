import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Loader2, ChevronLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useNotice } from '../hooks/useNotice.js';
import {
  useDestinationDetail,
  useFavoriteGuides,
  useDestinationPlaces,
  useToggleFavoriteGuide,
} from '../hooks/useDestinations.js';
import { useCloneItineraryMutation, useFollowItineraryMutation } from '../hooks/useItineraries.js';
import { DESTINATION_TABS } from '../utils/constants.js';
import { shareUrl } from '../utils/share.js';
import DestinationHero from '../components/destinationDetail/DestinationHero.jsx';
import DestinationActions from '../components/destinationDetail/DestinationActions.jsx';
import DestinationOverview from '../components/destinationDetail/DestinationOverview.jsx';
import DestinationItineraries from '../components/destinationDetail/DestinationItineraries.jsx';
import DestinationPlaces from '../components/destinationDetail/DestinationPlaces.jsx';
import DestinationReviews from '../components/destinationDetail/DestinationReviews.jsx';

export default function DestinationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState('Overview');
  const [placeType, setPlaceType] = useState('');
  const { notice, showNotice } = useNotice();
  const [loginPrompt, setLoginPrompt] = useState('');

  const { data: destination, isPending: destLoading, isError: destError } = useDestinationDetail(id);
  const { data: favGuides } = useFavoriteGuides(Boolean(user));
  const { data: placesData } = useDestinationPlaces(
    id,
    placeType ? { type: placeType } : {},
    { queryKey: ['places', id, placeType], enabled: tab === 'Places' || tab === 'Overview' }
  );

  const isGuideFav = Boolean(user && favGuides?.some((g) => g._id === id));

  const favGuideMutation = useToggleFavoriteGuide(id, (res) => {
    showNotice(res.favorited ? 'Guide saved to favourites.' : 'Guide removed from favourites.', 3000);
  });

  const cloneMutation = useCloneItineraryMutation({
    destinationId: id,
    onSuccess: () => {
      showNotice('Itinerary cloned! View it in Itineraries → Cloned. You can now review this guide.', 4000);
    },
  });

  const followMutation = useFollowItineraryMutation({
    destinationId: id,
    onSuccess: (res) => {
      showNotice(res.message || (res.isFollowing ? 'Following itinerary.' : 'Unfollowed itinerary.'), 3500);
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
    favGuideMutation.mutate(id);
  };

  const handleShare = async () => {
    const message = await shareUrl({
      title: destination?.name,
      text: `Check out ${destination?.name} on Traveltrove!`,
      copiedMessage: 'Guide link copied to clipboard!',
    });
    if (message) showNotice(message, message.startsWith('Share link') ? 4000 : 3000);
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

  return (
    <div>
      <Link to="/" className="mb-4 flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> All Destinations
      </Link>

      <DestinationHero destination={destination} />

      <DestinationActions
        destination={destination}
        isGuideFav={isGuideFav}
        isSavingFav={favGuideMutation.isPending}
        onSaveGuide={handleSaveGuide}
        onShare={handleShare}
      />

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

      <div className="mb-6 overflow-x-auto">
        <div className="tab-nav w-fit" role="tablist" aria-label="Destination guide sections">
          {DESTINATION_TABS.map((t) => (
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
        <DestinationItineraries
          destinationId={id}
          destinationImage={destination.images?.[0] || ''}
          itineraries={destination.publicItineraries ?? []}
          user={user}
          onFollow={handleFollowItinerary}
          isFollowPendingId={followMutation.isPending ? followMutation.variables : null}
          onClone={(itinId) => cloneMutation.mutate(itinId)}
          isCloning={cloneMutation.isPending}
        />
      )}

      {tab === 'Places' && (
        <DestinationPlaces places={placesData ?? []} placeType={placeType} setPlaceType={setPlaceType} />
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
