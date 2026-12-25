import { MapPin } from 'lucide-react';

export default function DestinationHero({ destination }) {
  return (
    <div className="mb-6 overflow-hidden rounded-2xl shadow-md">
      <div className="relative h-60 bg-gradient-to-br from-brand-200 to-brand-400 sm:h-80">
        {destination.images?.[0] && (
          <img
            src={destination.images[0]}
            alt={destination.name}
            className="h-full w-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 p-6 text-white">
          <h1 className="text-3xl font-extrabold tracking-tight">{destination.name}</h1>
          <p className="flex items-center gap-1.5 text-sm text-white/80 mt-1">
            <MapPin className="h-4 w-4" aria-hidden="true" />{destination.country}
          </p>
        </div>
      </div>
    </div>
  );
}
