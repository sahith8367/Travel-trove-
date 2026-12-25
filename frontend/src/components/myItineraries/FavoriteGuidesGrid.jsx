import { Link } from 'react-router-dom';
import { Heart, MapPin } from 'lucide-react';

export default function FavoriteGuidesGrid({ guides, onRemove }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {guides.map((dest) => (
        <div key={dest._id} className="card-hover overflow-hidden">
          <Link to={`/destinations/${dest._id}`} className="block h-40 overflow-hidden bg-slate-100">
            {dest.images?.[0] && (
              <img
                src={dest.images[0]}
                alt={dest.name}
                className="h-full w-full object-cover"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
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
              onClick={() => onRemove(dest._id)}
              aria-label={`Remove ${dest.name} from favourites`}
              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
            >
              <Heart className="h-4 w-4 fill-rose-500" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
