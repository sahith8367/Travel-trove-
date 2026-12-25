import { Link } from 'react-router-dom';
import { Calendar, Heart, Share2 } from 'lucide-react';

export default function DestinationActions({
  destination,
  isGuideFav,
  isSavingFav,
  onSaveGuide,
  onShare,
}) {
  return (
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
          onClick={onSaveGuide}
          disabled={isSavingFav}
          className={`btn-secondary btn-sm gap-1.5 ${isGuideFav ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100' : ''}`}
        >
          <Heart className={`h-3.5 w-3.5 ${isGuideFav ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
          {isGuideFav ? 'Saved' : 'Save Guide'}
        </button>
        <button onClick={onShare} className="btn-secondary btn-sm gap-1.5">
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share
        </button>
        <Link to={`/itineraries/new?destinationId=${destination._id}`} className="btn-primary btn-sm">
          Plan Trip Here
        </Link>
      </div>
    </div>
  );
}
