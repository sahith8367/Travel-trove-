import { Hotel, UtensilsCrossed, Compass } from 'lucide-react';
import StarRating from '../common/StarRating.jsx';
import { getPlaceLabel } from '../../utils/format.js';

const PLACE_FILTERS = ['', 'hotel', 'restaurant', 'activity'];

export default function DestinationPlaces({ places = [], placeType, setPlaceType }) {
  return (
    <div>
      <div className="mb-4 flex gap-2 flex-wrap">
        {PLACE_FILTERS.map((t) => (
          <button
            key={t}
            onClick={() => setPlaceType(t)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
              placeType === t
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t === '' ? 'All' : t === 'hotel' ? 'Lodging' : t === 'restaurant' ? 'Dining' : 'Activities'}
          </button>
        ))}
      </div>

      {places.length === 0 ? (
        <div className="empty-state">
          <p className="font-semibold text-slate-700">No places found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {places.map((place) => (
            <div key={place._id} className="card p-4">
              <div className="flex items-start gap-3">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  place.type === 'hotel' ? 'bg-brand-50' : place.type === 'activity' ? 'bg-emerald-50' : 'bg-accent-50'
                }`}>
                  {place.type === 'hotel'
                    ? <Hotel className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    : place.type === 'activity'
                    ? <Compass className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    : <UtensilsCrossed className="h-4 w-4 text-accent-600" aria-hidden="true" />}
                </div>
                <div>
                  <p className="font-medium text-slate-900">{place.name}</p>
                  <p className="text-xs capitalize text-slate-400">{getPlaceLabel(place.type)}</p>
                  {place.description && <p className="text-xs text-slate-600 mt-1">{place.description}</p>}
                  {(place.avgRating ?? place.rating) && (
                    <div className="mt-1.5 flex items-center gap-1">
                      <StarRating rating={place.avgRating ?? place.rating} />
                      <span className="text-xs text-slate-500">{place.avgRating ?? place.rating}</span>
                    </div>
                  )}
                  {place.priceRange && (
                    <p className="mt-1 text-xs font-semibold text-accent-600">{place.priceRange}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
