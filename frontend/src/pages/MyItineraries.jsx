import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/axiosInstance.js';
import { Plus, Edit2, Trash2, Eye, Heart, Loader2, Map, MapPin, UserPlus, UserCheck } from 'lucide-react';

const TABS = ['Mine', 'Favourites', 'Favourite Guides'];

function ItinCard({ itin, onDelete, isDeleting, onToggleFollow, isFollowingPending, showDelete = true }) {
  const thumb = itin.image || itin.destinationId?.images?.[0] || '';
  return (
    <div className="card-hover flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5">
      {thumb && (
        <Link to={`/itineraries/${itin._id}`} className="h-28 w-full sm:h-20 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100">
          <img
            src={thumb}
            alt={itin.title}
            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </Link>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link to={`/itineraries/${itin._id}`} className="font-semibold text-slate-900 hover:text-brand-700 transition-colors truncate">
            {itin.title}
          </Link>
        </div>
        {itin.destinationId?.name && (
          <p className="mt-0.5 text-xs text-slate-500">{itin.destinationId.name}</p>
        )}
        <p className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1"><Heart className="h-3 w-3" aria-hidden="true" /> {itin.favoritesCount}</span>
          <span className="flex items-center gap-1"><UserCheck className="h-3 w-3" aria-hidden="true" /> {itin.followersCount ?? 0}</span>
          <span>{itin.days?.length ?? 0} day{itin.days?.length !== 1 ? 's' : ''}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => onToggleFollow(itin._id)}
          disabled={isFollowingPending}
          aria-pressed={Boolean(itin.isFollowing)}
          className={`btn-sm gap-1 ${
            itin.isFollowing
              ? 'btn-secondary border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100'
              : 'btn-primary'
          }`}
        >
          {itin.isFollowing
            ? <><UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> Following</>
            : <><UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Follow</>}
        </button>
        <Link
          to={`/itineraries/${itin._id}`}
          className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
          title="View"
          aria-label={`View ${itin.title}`}
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
        </Link>
        {showDelete && (
          <>
            <Link
              to={`/itineraries/${itin._id}/edit`}
              className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
              title="Edit"
              aria-label={`Edit ${itin.title}`}
            >
              <Edit2 className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              onClick={() => onDelete(itin._id)}
              disabled={isDeleting}
              className="rounded-xl border border-rose-200 p-2 text-rose-500 hover:bg-rose-50 disabled:opacity-50 transition-colors"
              title="Delete"
              aria-label={`Delete ${itin.title}`}
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function MyItineraries() {
  const [tab, setTab] = useState('Mine');
  const qc = useQueryClient();

  const mineQ = useQuery({
    queryKey: ['itineraries', 'mine'],
    queryFn:  () => api.get('/itineraries/mine').then((r) => r.data.data),
    enabled: tab === 'Mine',
  });

  const favQ = useQuery({
    queryKey: ['itineraries', 'favorites'],
    queryFn:  () => api.get('/itineraries/favorites').then((r) => r.data.data),
    enabled: tab === 'Favourites',
  });

  const guideFavQ = useQuery({
    queryKey: ['destinations', 'favorites'],
    queryFn:  () => api.get('/destinations/favorites').then((r) => r.data.data),
    enabled: tab === 'Favourite Guides',
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/itineraries/${id}`),
    onSuccess:  () => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
    },
  });

  const followMutation = useMutation({
    mutationFn: (id) => api.post(`/itineraries/${id}/follow`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['destination'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
    },
  });

  const removeGuideFavMutation = useMutation({
    mutationFn: (destId) => api.post(`/destinations/${destId}/favorite`),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['destinations', 'favorites'] }),
  });

  const handleDelete = (id) => {
    if (!confirm('Delete this itinerary? This cannot be undone.')) return;
    deleteMutation.mutate(id);
  };

  const isPending = tab === 'Mine' ? mineQ.isPending : tab === 'Favourites' ? favQ.isPending : guideFavQ.isPending;
  const items = (tab === 'Mine' ? mineQ.data : tab === 'Favourites' ? favQ.data : guideFavQ.data) ?? [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
        <h1 className="page-heading">My Itineraries & Favourites</h1>
        <Link to="/itineraries/new" className="btn-primary gap-1.5">
          <Plus className="h-4 w-4" aria-hidden="true" /> New Itinerary
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-6 overflow-x-auto">
        <div className="tab-nav w-fit" role="tablist">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`tab-btn whitespace-nowrap ${tab === t ? 'tab-active' : ''}`}
            >
              {t !== 'Mine' && <Heart className="inline h-3.5 w-3.5 mr-1" aria-hidden="true" />}
              {t}
            </button>
          ))}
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
          <p className="font-semibold text-slate-700">
            {tab === 'Mine' ? 'No itineraries yet' : tab === 'Favourites' ? 'No favourite itineraries yet' : 'No favourite guides yet'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {tab === 'Mine'
              ? 'Plan your perfect trip, day by day.'
              : 'Browse destinations and itineraries and save the ones you love.'}
          </p>
          <Link to={tab === 'Mine' ? '/itineraries/new' : '/'} className="btn-primary mt-5 gap-1.5">
            {tab === 'Mine' ? <><Plus className="h-4 w-4" aria-hidden="true" /> Create your first itinerary</> : 'Explore Guides'}
          </Link>
        </div>
      ) : tab === 'Favourite Guides' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((dest) => (
            <div key={dest._id} className="card-hover overflow-hidden">
              <Link to={`/destinations/${dest._id}`} className="block h-40 overflow-hidden bg-slate-100">
                {dest.images?.[0] && (
                  <img src={dest.images[0]} alt={dest.name} className="h-full w-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                )}
              </Link>
              <div className="p-4 flex items-start justify-between gap-2">
                <div>
                  <Link to={`/destinations/${dest._id}`} className="font-semibold text-slate-900 hover:text-brand-700">
                    {dest.name}
                  </Link>
                  <p className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                    <MapPin className="h-3 w-3" aria-hidden="true" /> {dest.country}
                  </p>
                </div>
                <button
                  onClick={() => removeGuideFavMutation.mutate(dest._id)}
                  aria-label={`Remove ${dest.name} from favourites`}
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                >
                  <Heart className="h-4 w-4 fill-rose-500" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((itin) => (
            <ItinCard
              key={itin._id}
              itin={itin}
              showDelete={tab === 'Mine'}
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
