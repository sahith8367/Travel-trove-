import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Heart, Loader2, Map, UserCheck, Copy } from 'lucide-react';
import {
  useMyItineraries,
  useFollowingItineraries,
  useClonedItineraries,
  useFavoriteItineraries,
  useDeleteItineraryMutation,
  useFollowItineraryMutation,
} from '../hooks/useItineraries.js';
import { useFavoriteGuides, useToggleFavoriteGuide } from '../hooks/useDestinations.js';
import { useAuth } from '../hooks/useAuth.js';
import { MY_ITINERARY_TABS } from '../utils/constants.js';
import ItineraryCard from '../components/myItineraries/ItineraryCard.jsx';
import FavoriteGuidesGrid from '../components/myItineraries/FavoriteGuidesGrid.jsx';

const EMPTY_COPY = {
  Mine: {
    title: 'No itineraries yet',
    hint: 'Plan your perfect trip, day by day.',
  },
  Followed: {
    title: 'No followed itineraries yet',
    hint: 'Click Follow on any itinerary to track it here and unlock reviews for its destination guide.',
  },
  Cloned: {
    title: 'No cloned itineraries yet',
    hint: 'Click Clone on any itinerary to customize your own copy and review its destination guide.',
  },
  Favourites: {
    title: 'No favourite itineraries yet',
    hint: 'Browse destinations and itineraries and save the ones you love.',
  },
  'Favourite Guides': {
    title: 'No favourite guides yet',
    hint: 'Browse destinations and save the guides you love.',
  },
};

const TAB_ICONS = {
  Followed: UserCheck,
  Cloned: Copy,
  Favourites: Heart,
  'Favourite Guides': Heart,
};

export default function MyItineraries() {
  const { user } = useAuth();
  const [tab, setTab] = useState(MY_ITINERARY_TABS[0]);

  const mineQ = useMyItineraries(tab === 'Mine');
  const followedQ = useFollowingItineraries(tab === 'Followed', true);
  const clonedQ = useClonedItineraries(tab === 'Cloned', true);
  const favQ = useFavoriteItineraries(tab === 'Favourites');
  const guideFavQ = useFavoriteGuides(tab === 'Favourite Guides');

  const deleteMutation = useDeleteItineraryMutation();
  const followMutation = useFollowItineraryMutation();
  const removeGuideFavMutation = useToggleFavoriteGuide();

  const handleDelete = (id) => {
    if (!confirm('Delete this itinerary? This cannot be undone.')) return;
    deleteMutation.mutate(id);
  };

  const queryByTab = {
    Mine: mineQ,
    Followed: followedQ,
    Cloned: clonedQ,
    Favourites: favQ,
    'Favourite Guides': guideFavQ,
  };
  const activeQuery = queryByTab[tab];
  const isPending = activeQuery.isPending;
  const items = activeQuery.data ?? [];
  const empty = EMPTY_COPY[tab];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
        <h1 className="page-heading">My Itineraries & Favourites</h1>
        <Link to="/itineraries/new" className="btn-primary gap-1.5">
          <Plus className="h-4 w-4" aria-hidden="true" /> New Itinerary
        </Link>
      </div>

      <div className="mb-6 overflow-x-auto">
        <div className="tab-nav w-fit" role="tablist">
          {MY_ITINERARY_TABS.map((t) => {
            const Icon = TAB_ICONS[t];
            return (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`tab-btn whitespace-nowrap ${tab === t ? 'tab-active' : ''}`}
              >
                {Icon && <Icon className="inline h-3.5 w-3.5 mr-1" aria-hidden="true" />}
                {t}
              </button>
            );
          })}
        </div>
      </div>

      {isPending ? (
        <div className="flex h-32 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
            <Map className="h-7 w-7 text-brand-400" aria-hidden="true" />
          </div>
          <p className="font-semibold text-slate-700">{empty.title}</p>
          <p className="mt-1 text-sm text-slate-500">{empty.hint}</p>
          <Link to={tab === 'Mine' ? '/itineraries/new' : '/'} className="btn-primary mt-5 gap-1.5">
            {tab === 'Mine' ? <><Plus className="h-4 w-4" aria-hidden="true" /> Create your first itinerary</> : 'Explore Guides'}
          </Link>
        </div>
      ) : tab === 'Favourite Guides' ? (
        <FavoriteGuidesGrid
          guides={items}
          onRemove={(destId) => removeGuideFavMutation.mutate(destId)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((itin) => (
            <ItineraryCard
              key={itin._id}
              itin={itin}
              currentUserId={user?._id}
              showDelete={tab === 'Mine' || tab === 'Cloned'}
              onDelete={handleDelete}
              isDeleting={deleteMutation.isPending && deleteMutation.variables === itin._id}
              onToggleFollow={(itinId) => followMutation.mutate(itinId)}
              isFollowingPending={followMutation.isPending && followMutation.variables === itin._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
