import { Filter } from 'lucide-react';
import { MONTHS } from '../../utils/date.js';

export default function FilterBar({
  country, setCountry,
  minBudget, setMinBudget,
  maxBudget, setMaxBudget,
  season, setSeason,
  onClear,
  onResetPage,
}) {
  const hasFilters = Boolean(country || minBudget || maxBudget || season);

  return (
    <section
      aria-label="Filter destination guides"
      className="card flex flex-wrap items-end gap-4 p-4 sm:p-5"
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 self-center pr-1">
        <Filter className="h-3.5 w-3.5" aria-hidden="true" /> Filters
      </div>

      <div className="min-w-[150px] flex-1">
        <label htmlFor="filter-country" className="label-xs">Country</label>
        <input
          id="filter-country"
          className="input-sm"
          placeholder="e.g. India"
          value={country}
          onChange={(e) => { setCountry(e.target.value); onResetPage(); }}
        />
      </div>

      <div className="min-w-[180px] flex-1">
        <span className="label-xs">Budget / day (₹)</span>
        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            aria-label="Minimum budget per day"
            placeholder="Min"
            className="input-sm"
            value={minBudget}
            onChange={(e) => { setMinBudget(e.target.value); onResetPage(); }}
          />
          <input
            type="number"
            min="0"
            aria-label="Maximum budget per day"
            placeholder="Max"
            className="input-sm"
            value={maxBudget}
            onChange={(e) => { setMaxBudget(e.target.value); onResetPage(); }}
          />
        </div>
      </div>

      <div className="min-w-[150px] flex-1">
        <label htmlFor="filter-season" className="label-xs">Best Season</label>
        <select
          id="filter-season"
          className="input-sm"
          value={season}
          onChange={(e) => { setSeason(e.target.value); onResetPage(); }}
        >
          <option value="">Any</option>
          {MONTHS.map((m) => <option key={m}>{m}</option>)}
        </select>
      </div>

      {hasFilters && (
        <button type="button" onClick={onClear} className="btn-ghost btn-sm shrink-0 text-brand-600">
          Clear filters
        </button>
      )}
    </section>
  );
}
