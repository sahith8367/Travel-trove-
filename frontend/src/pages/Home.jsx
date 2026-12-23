import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api/axiosInstance.js';
import HeroCarousel from '../components/home/HeroCarousel.jsx';
import FilterBar from '../components/home/FilterBar.jsx';
import DestinationCard, { DestinationSkeletonCard } from '../components/home/DestinationCard.jsx';

export default function Home() {
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [country, setCountry] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [season, setSeason] = useState('');
  const [page, setPage] = useState(1);

  const params = { page, limit: 9 };
  if (search) params.search = search;
  if (country) params.country = country;
  if (minBudget) params.minBudget = minBudget;
  if (maxBudget) params.maxBudget = maxBudget;
  if (season) params.season = season;

  const { data, isPending } = useQuery({
    queryKey: ['destinations', params],
    queryFn: () => api.get('/destinations', { params }).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const destinations = data?.data ?? [];
  const pagination = data?.pagination ?? {};

  const runSearch = () => {
    setSearch(draft);
    setPage(1);
  };

  const quickSearch = (term) => {
    setDraft(term);
    setSearch(term);
    setPage(1);
  };

  const clearSearch = () => {
    setDraft('');
    setSearch('');
    setPage(1);
  };

  const clearFilters = () => {
    setCountry('');
    setMinBudget('');
    setMaxBudget('');
    setSeason('');
    setPage(1);
  };

  return (
    <div className="w-full">
      <HeroCarousel
        draft={draft}
        setDraft={setDraft}
        search={search}
        onSearch={runSearch}
        onQuickSearch={quickSearch}
        onClear={clearSearch}
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <FilterBar
          country={country} setCountry={setCountry}
          minBudget={minBudget} setMinBudget={setMinBudget}
          maxBudget={maxBudget} setMaxBudget={setMaxBudget}
          season={season} setSeason={setSeason}
          onClear={clearFilters}
          onResetPage={() => setPage(1)}
        />

        <div className="min-w-0">
          {isPending ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <DestinationSkeletonCard key={i} />)}
            </div>
          ) : destinations.length === 0 ? (
            <div className="empty-state" role="status" aria-live="polite">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                <MapPin className="h-7 w-7 text-slate-400" aria-hidden="true" />
              </div>
              <p className="text-base font-semibold text-slate-700">No results found</p>
              <p className="mt-1 text-sm text-slate-500">Try adjusting your search or filters.</p>
              {(search || country || season || minBudget || maxBudget) && (
                <button
                  onClick={() => { clearSearch(); clearFilters(); }}
                  className="mt-4 text-sm font-medium text-brand-600 hover:underline"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between text-xs text-slate-500" aria-live="polite">
                <span>
                  Showing <strong className="text-slate-700">{destinations.length}</strong> of{' '}
                  <strong className="text-slate-700">{pagination.total ?? destinations.length}</strong> destination guide{(pagination.total ?? destinations.length) !== 1 ? 's' : ''}
                  {search ? ` for “${search}” (sorted by relevance)` : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {destinations.map((dest) => (
                  <DestinationCard key={dest._id} dest={dest} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    aria-label="Previous page"
                    className="rounded-xl border border-slate-200 bg-white p-2 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-sm font-medium text-slate-600">
                    Page {page} of {pagination.totalPages}
                  </span>
                  <button
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    aria-label="Next page"
                    className="rounded-xl border border-slate-200 bg-white p-2 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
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
