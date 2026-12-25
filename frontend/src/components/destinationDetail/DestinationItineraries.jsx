import { Link } from 'react-router-dom';
import { Copy, UserPlus, UserCheck, Heart, Map } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';

export default function DestinationItineraries({
  destinationId,
  destinationImage = '',
  itineraries = [],
  user,
  onFollow,
  isFollowPendingId,
  onClone,
  isCloning,
}) {
  return (
    <div className="space-y-4">
      {user && (
        <Link to={`/itineraries/new?destinationId=${destinationId}`} className="btn-secondary gap-2 w-fit">
          + Create your own itinerary
        </Link>
      )}

      {itineraries.length === 0 ? (
        <div className="empty-state mt-4">
          <p className="font-semibold text-slate-700">No public itineraries yet</p>
          <p className="mt-1 text-sm text-slate-500">Be the first to share an itinerary for this destination.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {itineraries.map((itin) => {
            const thumb = itin.image || destinationImage;
            const ownerId = itin.ownerId?._id ?? itin.ownerId;
            const isCreator = Boolean(user && String(ownerId) === String(user._id));
            return (
              <div key={itin._id} className="card-hover group flex flex-col overflow-hidden">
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

                  <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                    <Avatar src={itin.ownerId?.avatarUrl} name={itin.ownerId?.name} size="xs" />
                    <span className="truncate">{itin.ownerId?.name ?? 'Traveler'}</span>
                  </div>

                  <div className="mb-4 mt-2.5 flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Heart className="h-3 w-3" aria-hidden="true" /> {itin.favoritesCount ?? 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <UserCheck className="h-3 w-3" aria-hidden="true" /> {itin.followersCount ?? 0} follower{(itin.followersCount ?? 0) !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-3">
                    {isCreator ? (
                      <span className="badge-brand flex-1 justify-center py-1.5 text-[11px]">
                        Your itinerary
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onFollow(itin._id)}
                        disabled={isFollowPendingId === itin._id}
                        aria-pressed={Boolean(itin.isFollowing)}
                        className={`btn-sm flex-1 gap-1.5 ${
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
                    {user && !isCreator && (
                      <button
                        type="button"
                        onClick={() => onClone(itin._id)}
                        disabled={isCloning}
                        className="btn-secondary btn-sm flex-1 gap-1.5"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Clone
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
