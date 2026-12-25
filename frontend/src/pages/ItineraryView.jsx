import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useNotice } from '../hooks/useNotice.js';
import {
  useItinerary,
  useFavoriteItineraries,
  useCloneItineraryMutation,
  useFavoriteItineraryMutation,
  useFollowItineraryMutation,
} from '../hooks/useItineraries.js';
import { shareUrl } from '../utils/share.js';
import ItineraryHeader from '../components/itineraryView/ItineraryHeader.jsx';
import ItineraryDayList from '../components/itineraryView/ItineraryDayList.jsx';
import ItineraryReviews from '../components/itineraryView/ItineraryReviews.jsx';

export default function ItineraryView() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { notice, showNotice } = useNotice();
  const [loginPrompt, setLoginPrompt] = useState('');

  const { data: itin, isPending, error } = useItinerary(id);
  const favoritesQuery = useFavoriteItineraries(Boolean(user));

  const isFavorited = Boolean(user && favoritesQuery.data?.some((item) => item._id === id));

  const cloneMutation = useCloneItineraryMutation({
    onSuccess: (d) => navigate(`/itineraries/${d.data._id}/edit`),
  });

  const favMutation = useFavoriteItineraryMutation(id, (res) => {
    showNotice(res.favorited ? 'Saved to favourites.' : 'Removed from favourites.', 3000);
  });

  const followMutation = useFollowItineraryMutation({
    itineraryId: id,
    onSuccess: (res) => {
      showNotice(res.message || (res.isFollowing ? 'Following itinerary.' : 'Unfollowed itinerary.'), 3500);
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
    followMutation.mutate(id);
  };

  const handleShare = async () => {
    const message = await shareUrl({
      title: itin?.title,
      text: 'Check out this itinerary on Traveltrove!',
      copiedMessage: 'Itinerary link copied to clipboard!',
    });
    if (message) showNotice(message, message.startsWith('Share link') ? 4000 : 3000);
  };

  if (isPending) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (error || !itin) {
    return (
      <div className="card border-rose-200 bg-rose-50 p-10 text-center" role="alert">
        <p className="font-bold text-rose-700 text-lg">Itinerary not found.</p>
        <p className="mt-1 text-sm text-rose-600">It may have been deleted.</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">← Back to Guides</Link>
      </div>
    );
  }

  const ownerId = itin.ownerId?._id ?? itin.ownerId;
  const isCreator = Boolean(user && String(ownerId) === String(user._id));
  const isOwner = Boolean(isCreator || user?.role === 'admin');
  const canClone = !isCreator;

  return (
    <div>
      <Link to="/itineraries" className="mb-4 flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> My Itineraries
      </Link>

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

      <ItineraryHeader
        itinerary={itin}
        user={user}
        isCreator={isCreator}
        isOwner={isOwner}
        canClone={canClone}
        isFavorited={isFavorited}
        followPending={followMutation.isPending}
        favPending={favMutation.isPending}
        clonePending={cloneMutation.isPending}
        onFollow={handleFollow}
        onFavorite={handleFavorite}
        onShare={handleShare}
        onClone={() => cloneMutation.mutate(id)}
      />

      <ItineraryDayList days={itin.days} />

      <ItineraryReviews
        itineraryId={id}
        destinationName={itin.destinationId?.name}
        user={user}
      />
    </div>
  );
}
