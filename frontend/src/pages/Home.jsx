import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/axiosInstance.js';
import { MapPin, Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

const SEASONS = ['January','February','March','April','May','June',
                 'July','August','September','October','November','December'];

function SkeletonCard() {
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

export default function Home() {
  const [search, setSearch]       = useState('');
  const [draft, setDraft]         = useState('');
  const [country, setCountry]     = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [season, setSeason]       = useState('');
  const [page, setPage]           = useState(1);

  const params = { page, limit: 9 };
  if (search)    params.search    = search;
  if (country)   params.country   = country;
  if (minBudget) params.minBudget = minBudget;
  if (maxBudget) params.maxBudget = maxBudget;
  if (season)    params.season    = season;

  const { data, isPending } = useQuery({
    queryKey: ['destinations', params],
    queryFn:  () => api.get('/destinations', { params }).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const destinations = data?.data       ?? [];
  const pagination   = data?.pagination ?? {};

  const runSearch = () => { setSearch(draft); setPage(1); };

  const clearFilters = () => {
    setCountry(''); setMinBudget(''); setMaxBudget(''); setSeason(''); setPage(1);
  };

  return (
    <div>
      {/* Hero */}
      <section className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 px-6 py-16 text-center text-white shadow-xl relative">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 25% 50%, white 1px, transparent 1px), radial-gradient(circle at 75% 50%, white 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
        <div className="relative">
          <h1 className="text-5xl font-black tracking-tighter mb-3">
            Discover Your Next Adventure
          </h1>
          <p className="mx-auto mb-8 max-w-lg text-brand-200 text-sm leading-relaxed">
            Browse destinations, build day-by-day itineraries, chat with fellow travellers, and book in minutes.
          </p>
          <div className="mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-lg">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              placeholder="Search destinations…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runSearch()}
            />
            <button
              onClick={runSearch}
              className="rounded-xl bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 transition-colors"
            >
              Search
            </button>
          </div>
        </div>
      </section>

      <div className="flex gap-6">
        {/* Filters sidebar */}
        <aside className="hidden w-52 shrink-0 space-y-5 lg:block">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Filters
          </h2>

          <div>
            <label className="label-xs">Country</label>
            <input
              className="input-sm"
              placeholder="e.g. India"
              value={country}
              onChange={(e) => { setCountry(e.target.value); setPage(1); }}
            />
          </div>

          <div>
            <label className="label-xs">Budget / day (₹)</label>
            <div className="mt-1 flex gap-1">
              <input
                type="number" min="0" placeholder="Min"
                className="input-sm"
                value={minBudget}
                onChange={(e) => { setMinBudget(e.target.value); setPage(1); }}
              />
              <input
                type="number" min="0" placeholder="Max"
                className="input-sm"
                value={maxBudget}
                onChange={(e) => { setMaxBudget(e.target.value); setPage(1); }}
              />
            </div>
          </div>

          <div>
            <label className="label-xs">Best Season</label>
            <select
              className="input-sm"
              value={season}
              onChange={(e) => { setSeason(e.target.value); setPage(1); }}
            >
              <option value="">Any</option>
              {SEASONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          {(country || minBudget || maxBudget || season) && (
            <button onClick={clearFilters} className="text-xs font-medium text-brand-600 hover:underline">
              Clear filters
            </button>
          )}
        </aside>

        {/* Grid */}
        <div className="flex-1 min-w-0">
          {isPending ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : destinations.length === 0 ? (
            <div className="empty-state">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                <MapPin className="h-7 w-7 text-slate-400" />
              </div>
              <p className="text-base font-semibold text-slate-700">No destinations found</p>
              <p className="mt-1 text-sm text-slate-500">Try adjusting your search or filters.</p>
              {(search || country || season) && (
                <button
                  onClick={() => { setSearch(''); setDraft(''); clearFilters(); }}
                  className="mt-4 text-sm font-medium text-brand-600 hover:underline"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {destinations.map((dest) => (
                  <Link
                    key={dest._id}
                    to={`/destinations/${dest._id}`}
                    className="card-hover group overflow-hidden"
                  >
                    <div className="relative h-44 overflow-hidden bg-gradient-to-br from-brand-100 to-brand-200">
                      {dest.images?.[0] ? (
                        <img
                          src={dest.images[0]} alt={dest.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <MapPin className="h-10 w-10 text-brand-400" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">{dest.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" />{dest.country}
                      </p>
                      {dest.avgBudgetPerDay && (
                        <p className="mt-1.5 text-xs font-semibold text-accent-600">
                          ₹{dest.avgBudgetPerDay.toLocaleString()}/day
                        </p>
                      )}
                      {dest.tags?.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {dest.tags.slice(0, 3).map((t) => (
                            <span key={t} className="badge-muted">{t}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-xl border border-slate-200 bg-white p-2 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-medium text-slate-600">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-xl border border-slate-200 bg-white p-2 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
