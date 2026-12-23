import { useWatch } from 'react-hook-form';
import { Wallet, CalendarDays, ListChecks } from 'lucide-react';

export default function TripCostSummary({ control }) {
  const days = useWatch({ control, name: 'days' }) || [];

  const dayBreakdowns = days.map((day, idx) => {
    const activities = day?.activities || [];
    const subtotal = activities.reduce((sum, act) => {
      const val = parseFloat(act?.cost);
      return sum + (Number.isFinite(val) && val > 0 ? val : 0);
    }, 0);
    return {
      dayNumber: idx + 1,
      activityCount: activities.length,
      subtotal,
    };
  });

  const totalCost = dayBreakdowns.reduce((sum, d) => sum + d.subtotal, 0);
  const totalActivities = dayBreakdowns.reduce((sum, d) => sum + d.activityCount, 0);
  const avgPerDay = days.length > 0 ? Math.round(totalCost / days.length) : 0;

  return (
    <section
      aria-label="Trip cost summary"
      aria-live="polite"
      className="card border-brand-200 bg-gradient-to-br from-brand-50/70 to-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-800">
              Total Estimated Trip Cost
            </h2>
            <p className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              ₹{totalCost.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border border-slate-200">
            <CalendarDays className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            <span>
              <strong className="text-slate-900">{days.length}</strong> day{days.length !== 1 ? 's' : ''}
              {' · '}
              <strong className="text-slate-900">₹{avgPerDay.toLocaleString('en-IN')}</strong>/day
            </span>
          </span>
          <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 border border-slate-200">
            <ListChecks className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" />
            <span>
              <strong className="text-slate-900">{totalActivities}</strong> activit{totalActivities !== 1 ? 'ies' : 'y'}
            </span>
          </span>
        </div>
      </div>

      {dayBreakdowns.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-brand-100 pt-4 sm:grid-cols-3 md:grid-cols-4">
          {dayBreakdowns.map((d) => (
            <div
              key={d.dayNumber}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <span className="font-medium text-slate-600">Day {d.dayNumber}</span>
              <span className="font-bold text-accent-600">
                ₹{d.subtotal.toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
