import { useWatch } from 'react-hook-form';
import { calculateTripCost, formatCurrency } from '../../utils/format.js';

export default function TripCostSummary({ control }) {
  const days = useWatch({ control, name: 'days' }) || [];
  const { totalCost, totalActivities, avgPerDay } = calculateTripCost(days);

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
          {formatCurrency(totalCost)}
        </span>
      </div>

      <p className="text-xs text-slate-500">
        {days.length} day{days.length !== 1 ? 's' : ''}
        {' · '}
        {totalActivities} activit{totalActivities !== 1 ? 'ies' : 'y'}
        {' · '}
        {formatCurrency(avgPerDay)}/day
      </p>
    </section>
  );
}
