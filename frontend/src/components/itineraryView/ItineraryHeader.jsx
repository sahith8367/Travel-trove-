import { Link } from 'react-router-dom';
import { Heart, Copy, Edit2, Loader2, Share2, Calendar, UserPlus, UserCheck } from 'lucide-react';
import { formatDateRange } from '../../utils/date.js';
import { getItineraryThumb } from '../../utils/format.js';

export default function ItineraryHeader({
  itinerary,
  user,
  isCreator,
  isOwner,
  canClone,
  isFavorited,
  followPending,
  favPending,
  clonePending,
  onFollow,
  onFavorite,
  onShare,
  onClone,
}) {
  const coverImage = getItineraryThumb(itinerary);

  return (
    <>
      {coverImage && (
        <div className="mb-6 h-56 overflow-hidden rounded-2xl bg-slate-100 shadow-md sm:h-72">
          <img
            src={coverImage}
            alt={itinerary.title}
            className="h-full w-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </div>
      )}

      <div className="mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="page-heading">{itinerary.title}</h1>
            <div className="mt-2.5 flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Heart className="h-3 w-3" aria-hidden="true" /> {itinerary.favoritesCount} favorites
              </span>
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <UserCheck className="h-3 w-3" aria-hidden="true" /> {itinerary.followersCount ?? 0} follower{(itinerary.followersCount ?? 0) !== 1 ? 's' : ''}
              </span>
              <span className="text-xs text-slate-500">
                {itinerary.days?.length} day{itinerary.days?.length !== 1 ? 's' : ''}
              </span>
              {itinerary.startDate && (
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {formatDateRange(itinerary.startDate, itinerary.endDate)}
                </span>
              )}
              {(itinerary.preferences ?? []).map((p) => (
                <span key={p} className="badge-brand">{p}</span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!isCreator && (
              <button
                type="button"
                onClick={onFollow}
                disabled={followPending}
                aria-pressed={Boolean(itinerary.isFollowing)}
                className={`btn-sm gap-1.5 ${
                  itinerary.isFollowing
                    ? 'btn-secondary border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100'
                    : 'btn-primary'
                }`}
              >
                {itinerary.isFollowing
                  ? <><UserCheck className="h-3.5 w-3.5" aria-hidden="true" /> Following</>
                  : <><UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Follow</>}
              </button>
            )}
            <button
              onClick={onFavorite}
              disabled={favPending}
              className={`btn-secondary btn-sm gap-1.5 ${
                isFavorited
                  ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
              {isFavorited ? 'Favorited' : 'Favorite'}
            </button>
            <button onClick={onShare} className="btn-secondary btn-sm gap-1.5">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share
            </button>
            {canClone && user && (
              <button
                onClick={onClone}
                disabled={clonePending}
                className="btn-secondary btn-sm gap-1.5"
              >
                {clonePending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                Clone & Edit
              </button>
            )}
            {isOwner && (
              <Link to={`/itineraries/${itinerary._id}/edit`} className="btn-primary btn-sm gap-1.5">
                <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
