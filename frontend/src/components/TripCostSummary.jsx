import { useWatch } from 'react-hook-form';

export default function TripCostSummary({ control }) {
  const days = useWatch({ control, name: 'days' }) || [];

  let totalCost = 0;
  let totalActivities = 0;
  for (const day of days) {
    const activities = day?.activities || [];
    totalActivities += activities.length;
    for (const act of activities) {
      const val = parseFloat(act?.cost);
      if (Number.isFinite(val) && val > 0) totalCost += val;
    }
  }

  const avgPerDay = days.length > 0 ? Math.round(totalCost / days.length) : 0;

  return (
    <section
      aria-label="Trip cost summary"
      aria-live="polite"
      className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4"
    >
      <div className="flex items-baseline gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
          Estimated Total
        </span>
        <span className="text-2xl font-bold tracking-tight text-slate-900">
          ₹{totalCost.toLocaleString('en-IN')}
        </span>
      </div>

      <p className="text-xs text-slate-500">
        {days.length} day{days.length !== 1 ? 's' : ''}
        {' · '}
        {totalActivities} activit{totalActivities !== 1 ? 'ies' : 'y'}
        {' · '}
        ₹{avgPerDay.toLocaleString('en-IN')}/day
      </p>
    </section>
  );
}
