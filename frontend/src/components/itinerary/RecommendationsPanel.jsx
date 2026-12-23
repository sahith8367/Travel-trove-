import { Hotel, UtensilsCrossed, Compass } from 'lucide-react';

export default function RecommendationsPanel({
  places,
  isError,
  dayFields,
  targetDayIdx,
  setTargetDayIdx,
  addedMsg,
  onAdd,
}) {
  return (
    <div className="card p-5 space-y-3 border-brand-200 bg-brand-50/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-brand-900">
          Recommended Lodging, Dining & Activities
        </h2>
        <div className="flex items-center gap-2">
          <label htmlFor="rec-target-day" className="text-xs font-medium text-brand-800">
            Add to:
          </label>
          <select
            id="rec-target-day"
            value={targetDayIdx}
            onChange={(e) => setTargetDayIdx(Number(e.target.value))}
            className="rounded-lg border border-brand-200 bg-white px-2.5 py-1 text-xs font-semibold text-brand-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            {dayFields.map((d, idx) => (
              <option key={d.id} value={idx}>Day {idx + 1}</option>
            ))}
          </select>
        </div>
      </div>

      {addedMsg && (
        <p role="status" aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
          {addedMsg}
        </p>
      )}

      {isError ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          Location unavailable — could not load recommendations for this destination.
        </p>
      ) : !places?.length ? (
        <p className="text-xs text-slate-500">No recommendations available yet for this destination.</p>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {places.slice(0, 8).map((place) => (
            <div key={place._id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-xs font-semibold text-slate-800 truncate">
                  {place.type === 'hotel' ? (
                    <Hotel className="h-3.5 w-3.5 text-brand-600 shrink-0" aria-hidden="true" />
                  ) : place.type === 'activity' ? (
                    <Compass className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                  ) : (
                    <UtensilsCrossed className="h-3.5 w-3.5 text-accent-600 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{place.name}</span>
                </p>
                <p className="text-[11px] capitalize text-slate-500 mt-0.5">
                  {place.type === 'hotel' ? 'Lodging' : place.type === 'restaurant' ? 'Dining' : 'Activity'}
                  {place.priceRange ? ` · ${place.priceRange}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAdd(place, targetDayIdx)}
                className="shrink-0 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100"
              >
                + Day {targetDayIdx + 1}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
