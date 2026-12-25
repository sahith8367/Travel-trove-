import { Link } from 'react-router-dom';
import { Edit2, Trash2, Eye, Heart, Loader2, UserPlus, UserCheck, Map, MapPin, Calendar } from 'lucide-react';
import { getItineraryThumb } from '../../utils/format.js';

export default function ItineraryCard({
  itin,
  currentUserId,
  onDelete,
  isDeleting,
  onToggleFollow,
  isFollowingPending,
  showDelete = true,
}) {
  const thumb = getItineraryThumb(itin);
  const ownerId = itin.ownerId?._id ?? itin.ownerId;
  const isCreator = Boolean(currentUserId && String(ownerId) === String(currentUserId));

  return (
    <div className="card-hover group flex flex-col overflow-hidden">
      <Link
        to={`/itineraries/${itin._id}`}
        className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-brand-100 to-brand-200"
      >
        {thumb ? (
          <img
            src={thumb}
            alt={itin.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Map className="h-10 w-10 text-brand-400" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link
          to={`/itineraries/${itin._id}`}
          className="font-semibold text-slate-900 group-hover:text-brand-700 transition-colors line-clamp-1"
        >
          {itin.title}
        </Link>

        {itin.destinationId?.name && (
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{itin.destinationId.name}</span>
          </p>
        )}

        <div className="mb-4 mt-2.5 flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <Heart className="h-3 w-3" aria-hidden="true" /> {itin.favoritesCount ?? 0}
          </span>
          <span className="flex items-center gap-1">
            <UserCheck className="h-3 w-3" aria-hidden="true" /> {itin.followersCount ?? 0}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" aria-hidden="true" />
            {itin.days?.length ?? 0} day{itin.days?.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          {isCreator ? (
            <span className="badge-brand text-[11px]">Your itinerary</span>
          ) : (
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
          )}

          <div className="flex items-center gap-1.5">
            <Link
              to={`/itineraries/${itin._id}`}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
              title="View"
              aria-label={`View ${itin.title}`}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
            </Link>
            {showDelete && (
              <>
                <Link
                  to={`/itineraries/${itin._id}/edit`}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                  title="Edit"
                  aria-label={`Edit ${itin.title}`}
                >
                  <Edit2 className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  onClick={() => onDelete(itin._id)}
                  disabled={isDeleting}
                  className="rounded-lg border border-rose-200 p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-50 transition-colors"
                  title="Delete"
                  aria-label={`Delete ${itin.title}`}
                >
                  {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" aria-hidden="true" />}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
