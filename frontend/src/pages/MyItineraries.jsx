import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/axiosInstance.js';
import { Plus, Edit2, Trash2, Eye, Heart, Globe, Lock, Loader2, Map } from 'lucide-react';

const TABS = ['Mine', 'Favorites'];

function ItinCard({ itin, onDelete, isDeleting }) {
  return (
    <div className="card-hover flex flex-col sm:flex-row sm:items-center gap-4 p-5">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link to={`/itineraries/${itin._id}`} className="font-semibold text-slate-900 hover:text-brand-700 transition-colors truncate">
            {itin.title}
          </Link>
          <span className={itin.isPublic ? 'badge-success' : 'badge-muted'}>
            {itin.isPublic
              ? <><Globe className="h-3 w-3" /> Public</>
              : <><Lock className="h-3 w-3" /> Private</>
            }
          </span>
        </div>
        {itin.destinationId?.name && (
          <p className="mt-0.5 text-xs text-slate-500">{itin.destinationId.name}</p>
        )}
        <p className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {itin.favoritesCount}</span>
          <span>{itin.days?.length ?? 0} day{itin.days?.length !== 1 ? 's' : ''}</span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          to={`/itineraries/${itin._id}`}
          className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
          title="View"
        >
          <Eye className="h-4 w-4" />
        </Link>
        <Link
          to={`/itineraries/${itin._id}/edit`}
          className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
          title="Edit"
        >
          <Edit2 className="h-4 w-4" />
        </Link>
        <button
          onClick={() => onDelete(itin._id)}
          disabled={isDeleting}
          className="rounded-xl border border-rose-200 p-2 text-rose-500 hover:bg-rose-50 disabled:opacity-50 transition-colors"
          title="Delete"
        >
          {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </button>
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
    enabled: tab === 'Favorites',
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/itineraries/${id}`),
    onSuccess:  () => qc.invalidateQueries({ queryKey: ['itineraries', 'mine'] }),
  });

  const handleDelete = (id) => {
    if (!confirm('Delete this itinerary? This cannot be undone.')) return;
    deleteMutation.mutate(id);
  };

  const { data, isPending } = tab === 'Mine' ? mineQ : favQ;
  const items = data ?? [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="page-heading">My Itineraries</h1>
        <Link to="/itineraries/new" className="btn-primary gap-1.5">
          <Plus className="h-4 w-4" /> New Itinerary
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="tab-nav w-fit">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`tab-btn ${tab === t ? 'tab-active' : ''}`}
            >
              {t === 'Favorites' && <Heart className="inline h-3.5 w-3.5 mr-1" />}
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
            <Map className="h-7 w-7 text-brand-400" />
          </div>
          <p className="font-semibold text-slate-700">
            {tab === 'Mine' ? 'No itineraries yet' : 'No favorites yet'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {tab === 'Mine'
              ? 'Plan your perfect trip, day by day.'
              : 'Browse public itineraries and save the ones you love.'}
          </p>
          {tab === 'Mine' && (
            <Link to="/itineraries/new" className="btn-primary mt-5 gap-1.5">
              <Plus className="h-4 w-4" /> Create your first itinerary
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((itin) => (
            <ItinCard
              key={itin._id}
              itin={itin}
              onDelete={handleDelete}
              isDeleting={deleteMutation.isPending && deleteMutation.variables === itin._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
