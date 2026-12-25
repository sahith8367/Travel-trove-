import {
  Users, Compass, MapPin, Map, Star, Heart, Loader2,
} from 'lucide-react';
import { useAdminStats } from '../../hooks/useAdmin.js';

export default function OverviewTab({ onSelectTab }) {
  const { data: stats, isPending } = useAdminStats();

  if (isPending) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  const cards = [
    { label: 'Users', value: stats?.users ?? 0, Icon: Users, tab: 'Users' },
    { label: 'Guides', value: stats?.destinations ?? 0, Icon: Compass, tab: 'Guides & Destinations' },
    { label: 'Activities & Places', value: stats?.places ?? 0, Icon: MapPin, tab: 'Activities & Places' },
    { label: 'Itineraries', value: stats?.itineraries ?? 0, Icon: Map, tab: 'Itineraries' },
    { label: 'Reviews', value: stats?.reviews ?? 0, Icon: Star, tab: 'Reviews & Ratings' },
    { label: 'Saved Favorites', value: (stats?.favorites ?? 0) + (stats?.favoriteGuides ?? 0), Icon: Heart, tab: null },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ label, value, Icon, tab }) => (
        <button
          key={label}
          type="button"
          onClick={() => tab && onSelectTab(tab)}
          disabled={!tab}
          className={`card p-5 text-left flex items-center justify-between gap-4 ${tab ? 'hover:border-brand-300 hover:shadow-md transition-all cursor-pointer' : 'cursor-default'}`}
        >
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-3xl font-extrabold text-slate-900">{value}</p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        </button>
      ))}
    </div>
  );
}
