import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Heart, Copy, Edit2, ChevronLeft, Globe, Lock, Loader2, Clock, MapPin } from 'lucide-react';

export default function ItineraryView() {
  const { id }   = useParams();
  const { user } = useAuth();
  const qc       = useQueryClient();
  const navigate = useNavigate();

  const { data, isPending, error } = useQuery({
    queryKey: ['itinerary', id],
    queryFn:  () => api.get(`/itineraries/${id}`).then((r) => r.data.data),
    retry: false,
  });

  const cloneMutation = useMutation({
    mutationFn: () => api.post(`/itineraries/${id}/clone`).then((r) => r.data),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['itineraries', 'mine'] });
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itinerary', id] });
      qc.invalidateQueries({ queryKey: ['itineraries', 'favorites'] });
    },
  });

  if (isPending) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (error) {
    const status = error.response?.status;
    return (
      <div className="card border-rose-200 bg-rose-50 p-10 text-center">
        <p className="font-bold text-rose-700 text-lg">
          {status === 403 ? 'This itinerary is private.' : 'Itinerary not found.'}
        </p>
        <p className="mt-1 text-sm text-rose-600">
          {status === 403 ? 'The owner has not made this public.' : 'It may have been deleted.'}
        </p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-brand-600 hover:underline">← Back to Home</Link>
      </div>
    );
  }

  const itin    = data;
  const isOwner = user && itin.ownerId === user._id;
  const canClone = !isOwner && itin.isPublic;

  return (
    <div>
      <Link to="/itineraries" className="mb-4 flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        <ChevronLeft className="h-4 w-4" /> My Itineraries
      </Link>

      <div className="mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="page-heading">{itin.title}</h1>
            <div className="mt-2.5 flex items-center gap-3 flex-wrap">
              <span className={itin.isPublic ? 'badge-success' : 'badge-muted'}>
                {itin.isPublic
                  ? <><Globe className="h-3 w-3" /> Public</>
                  : <><Lock className="h-3 w-3" /> Private</>
                }
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Heart className="h-3 w-3" /> {itin.favoritesCount} favorites
              </span>
              <span className="text-xs text-slate-500">
                {itin.days?.length} day{itin.days?.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {user && (
              <button
                onClick={() => favMutation.mutate()}
                disabled={favMutation.isPending}
                className={`btn-secondary btn-sm gap-1.5 ${
                  isFavorited
                    ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`} />
                {isFavorited ? 'Favorited' : 'Favorite'}
              </button>
            )}
            {canClone && user && (
              <button
                onClick={() => cloneMutation.mutate()}
                disabled={cloneMutation.isPending}
                className="btn-secondary btn-sm gap-1.5"
              >
                {cloneMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}
                Clone & Edit
              </button>
            )}
            {isOwner && (
              <Link
                to={`/itineraries/${id}/edit`}
                className="btn-primary btn-sm gap-1.5"
              >
                <Edit2 className="h-3.5 w-3.5" /> Edit
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Days */}
      <div className="space-y-6">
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
                      <div className="flex shrink-0 items-start gap-1 text-xs text-slate-400 mt-0.5 w-16">
                        <Clock className="h-3.5 w-3.5 shrink-0" /> {act.time}
                      </div>
                    )}
                    <div className="flex-1 border-l-2 border-brand-100 pl-4">
                      <p className="font-semibold text-slate-900">{act.title}</p>
                      {act.location && (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3 w-3" />{act.location}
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
    </div>
  );
}
