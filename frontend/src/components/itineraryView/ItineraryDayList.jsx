import { Clock, MapPin } from 'lucide-react';
import { calculateTripCost, formatCurrency } from '../../utils/format.js';

export default function ItineraryDayList({ days }) {
  const { totalCost, totalActivities, avgPerDay } = calculateTripCost(days);

  return (
    <div className="mb-10 space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 items-start">
        {days?.map((day) => {
          const activities = day.activities ?? [];
          return (
            <div key={day.dayNumber} className="card overflow-hidden">
              <div className="flex items-center justify-between bg-gradient-to-r from-brand-700 to-brand-600 px-4 py-2.5 text-white">
                <h2 className="text-sm font-bold tracking-wide">Day {day.dayNumber}</h2>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium">
                  {activities.length} item{activities.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {activities.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-slate-400 italic">No activities planned.</p>
                ) : (
                  activities.map((act, i) => (
                    <div key={i} className="px-4 py-2.5 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 leading-snug">{act.title}</p>
                        {act.cost != null && (
                          <span className="shrink-0 text-xs font-semibold text-accent-600">
                            {formatCurrency(act.cost)}
                          </span>
                        )}
                      </div>

                      {(act.time || act.location) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                          {act.time && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" /> {act.time}
                            </span>
                          )}
                          {act.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" /> {act.location}
                            </span>
                          )}
                        </div>
                      )}

                      {act.notes && (
                        <p className="text-xs text-slate-600 leading-relaxed">{act.notes}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="flex items-baseline gap-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Total Budget Cost
          </span>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            {formatCurrency(totalCost)}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          {days?.length ?? 0} day{(days?.length ?? 0) !== 1 ? 's' : ''}
          {' · '}
          {totalActivities} activit{totalActivities !== 1 ? 'ies' : 'y'}
          {' · '}
          {formatCurrency(avgPerDay)}/day
        </p>
      </div>
    </div>
  );
}
