import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

export default function DestinationCard({ dest }) {
  return (
    <Link to={`/destinations/${dest._id}`} className="card-hover group overflow-hidden">
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-brand-100 to-brand-200">
        {dest.images?.[0] ? (
          <img
            src={dest.images[0]}
            alt={`${dest.name}, ${dest.country}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <MapPin className="h-10 w-10 text-brand-400" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="p-4">
        <p className="font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">
          {dest.name}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3 w-3" aria-hidden="true" />
          {dest.country}
        </p>
        {dest.description && (
          <p className="mt-2 line-clamp-2 text-xs text-slate-600 leading-relaxed">
            {dest.description}
          </p>
        )}
        {dest.avgBudgetPerDay && (
          <p className="mt-2 text-xs font-semibold text-accent-600">
            ₹{dest.avgBudgetPerDay.toLocaleString()}/day
          </p>
        )}
        {dest.tags?.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1">
            {dest.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="badge-muted">{tag}</span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}

export function DestinationSkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="h-44 animate-pulse bg-slate-200" />
      <div className="p-4 space-y-2.5">
        <div className="h-4 w-3/4 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-3 w-1/2 animate-pulse rounded-lg bg-slate-200" />
        <div className="flex gap-1.5">
          <div className="h-5 w-14 animate-pulse rounded-full bg-slate-200" />
          <div className="h-5 w-14 animate-pulse rounded-full bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
