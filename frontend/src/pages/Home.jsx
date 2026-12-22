import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/axiosInstance.js';
import { MapPin, Search, Filter, ChevronLeft, ChevronRight } from 'lucide-react';

const SEASONS = ['January','February','March','April','May','June',
                 'July','August','September','October','November','December'];

const HERO_SLIDES = [
  {
    title: 'Bali, Indonesia',
    url: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Santorini, Greece',
    url: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Swiss Alps, Switzerland',
    url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Tokyo, Japan',
    url: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Maldives',
    url: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Machu Picchu, Peru',
    url: 'https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1600&q=85',
  },
  {
    title: 'Iceland',
    url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1600&q=85',
  },
];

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
  const [slideIdx, setSlideIdx]   = useState(0);
  const [paused, setPaused]       = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => clearInterval(id);
  }, [paused]);

  const prevSlide = () => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const nextSlide = () => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);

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
    <div className="w-full">
      {/* Full-width Hero — edge-to-edge auto-sliding photography (no color grading) */}
      <section
        aria-label="Featured destinations"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="group relative flex min-h-[420px] w-full items-center justify-center overflow-hidden bg-slate-900 px-6 py-20 text-center text-white shadow-lg sm:min-h-[500px] sm:py-24"
      >
        {/* Sliding background images */}
        {HERO_SLIDES.map((slide, idx) => {
          const active = idx === slideIdx;
          return (
            <img
              key={slide.url}
              src={slide.url}
              alt={active ? slide.title : ''}
              aria-hidden={!active}
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-in-out ${
                active ? 'opacity-100 scale-105' : 'opacity-0 scale-100 pointer-events-none'
              }`}
            />
          );
        })}

        {/* Minimal neutral scrim solely for text legibility — zero color grading */}
        <div className="absolute inset-0 bg-black/25 pointer-events-none" aria-hidden="true" />

        {/* Prev / Next arrows */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Previous featured destination"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-black/35 p-2 text-white backdrop-blur-sm transition-all hover:bg-black/55 focus:outline-none focus:ring-2 focus:ring-white sm:left-4"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next featured destination"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-black/35 p-2 text-white backdrop-blur-sm transition-all hover:bg-black/55 focus:outline-none focus:ring-2 focus:ring-white sm:right-4"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Hero copy & search */}
        <div className="relative z-10">
          <h1 className="mb-3 text-4xl font-black tracking-tight sm:text-5xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)]">
            Discover Your Next Adventure
          </h1>
          <p className="mx-auto mb-8 max-w-lg text-sm leading-relaxed text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
            Browse destinations, build day-by-day itineraries, chat with fellow travellers, and book in minutes.
          </p>
          <div className="mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-lg">
            <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <input
              aria-label="Search destination guides"
              className="flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              placeholder="Search destinations, countries, or activities (e.g. Bali, Japan, beach)…"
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

        {/* Slide caption & dots */}
        <div className="absolute bottom-4 left-0 right-0 z-10 flex flex-col items-center gap-2">
          <span className="rounded-full bg-black/40 px-3 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
            {HERO_SLIDES[slideIdx].title}
          </span>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose hero slide">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.title}
                type="button"
                role="tab"
                aria-selected={idx === slideIdx}
                aria-label={`Show ${slide.title}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-2 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-white ${
                  idx === slideIdx ? 'w-6 bg-white' : 'w-2 bg-white/60 hover:bg-white/90'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-8 sm:px-6">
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
            <div className="empty-state" role="status" aria-live="polite">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                <MapPin className="h-7 w-7 text-slate-400" aria-hidden="true" />
              </div>
              <p className="text-base font-semibold text-slate-700">No results found</p>
              <p className="mt-1 text-sm text-slate-500">Try adjusting your search or filters.</p>
              {(search || country || season || minBudget || maxBudget) && (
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
              <div className="mb-3 flex items-center justify-between text-xs text-slate-500" aria-live="polite">
                <span>
                  Showing <strong className="text-slate-700">{destinations.length}</strong> of{' '}
                  <strong className="text-slate-700">{pagination.total ?? destinations.length}</strong> destination guide{(pagination.total ?? destinations.length) !== 1 ? 's' : ''}
                  {search ? ` for “${search}” (sorted by relevance)` : ''}
                </span>
              </div>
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
                          src={dest.images[0]} alt={`${dest.name}, ${dest.country}`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <MapPin className="h-10 w-10 text-brand-400" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">{dest.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" aria-hidden="true" />{dest.country}
                      </p>
                      {dest.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-600 leading-relaxed">
                          {dest.description}
                        </p>
                      )}
                      {dest.avgBudgetPerDay && (
                        <p className="mt-2 text-xs font-semibold text-accent-600">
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
