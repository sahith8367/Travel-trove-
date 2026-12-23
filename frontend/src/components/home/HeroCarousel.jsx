import { useEffect, useState } from 'react';
import { Search, ChevronLeft, ChevronRight, X, ArrowRight } from 'lucide-react';

const HERO_SLIDES = [
  { title: 'Bali, Indonesia', url: '/assets/images/photo-1537996194471-e657df975ab4.jpg' },
  { title: 'Santorini, Greece', url: '/assets/images/photo-1570077188670-e3a8d69ac5ff.jpg' },
  { title: 'Swiss Alps, Switzerland', url: '/assets/images/photo-1506905925346-21bda4d32df4.jpg' },
  { title: 'Tokyo, Japan', url: '/assets/images/photo-1540959733332-eab4deabeeaf.jpg' },
  { title: 'Maldives', url: '/assets/images/photo-1514282401047-d79a71a590e8.jpg' },
  { title: 'Machu Picchu, Peru', url: '/assets/images/photo-1526392060635-9d6019884377.jpg' },
  { title: 'Iceland', url: '/assets/images/photo-1531366936337-7c912a4589a7.jpg' },
];

const POPULAR_SEARCHES = ['Japan', 'Beach', 'Adventure', 'Heritage', 'Romantic'];

export default function HeroCarousel({ draft, setDraft, search, onSearch, onQuickSearch, onClear }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  // Auto-advance slides every 4 seconds unless hovered.
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [paused]);

  const prevSlide = () => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const nextSlide = () => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);

  return (
    <section
      aria-label="Featured destinations"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="group relative flex min-h-[420px] w-full items-center justify-center overflow-hidden bg-slate-900 px-6 py-20 text-center text-white shadow-lg sm:min-h-[500px] sm:py-24"
    >
      {/* Full-width auto-sliding photography (no color grading) */}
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

      {/* Minimal neutral scrim solely for text legibility */}
      <div className="absolute inset-0 bg-black/25 pointer-events-none" aria-hidden="true" />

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

      {/* Hero copy & unique minimal search capsule */}
      <div className="relative z-10 mx-auto w-full max-w-2xl px-2">
        <h1 className="mb-3 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
          Discover Your Next Adventure
        </h1>
        <p className="mx-auto mb-9 max-w-xl text-sm sm:text-base leading-relaxed text-white/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.6)]">
          Browse curated guides, plan custom day-by-day itineraries, and explore with fellow travellers worldwide.
        </p>

        <form
          role="search"
          aria-label="Search destination guides"
          onSubmit={(e) => { e.preventDefault(); onSearch(); }}
          className="mx-auto w-full max-w-xl rounded-full bg-white/20 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.35)] ring-1 ring-white/40 backdrop-blur-md transition-all duration-300 focus-within:bg-white/30 focus-within:ring-white/80"
        >
          <div className="flex items-center gap-2 rounded-full bg-white pl-5 pr-1.5 py-1.5 shadow-inner">
            <Search className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
            <input
              id="hero-search-input"
              aria-label="Search destination guides"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none sm:text-[15px]"
              placeholder="Where do you want to explore?"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            {draft && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear search"
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="submit"
              className="group/btn inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-brand-700 via-brand-600 to-accent-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:from-brand-800 hover:via-brand-700 hover:to-accent-700 hover:shadow-lg active:scale-95 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 sm:px-6"
            >
              <span>Search</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-0.5" aria-hidden="true" />
            </button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-medium text-white/85 drop-shadow">Popular:</span>
          {POPULAR_SEARCHES.map((term) => {
            const active = search.toLowerCase() === term.toLowerCase();
            return (
              <button
                key={term}
                type="button"
                onClick={() => onQuickSearch(term)}
                className={`rounded-full px-3 py-1 text-xs font-medium backdrop-blur-sm transition-all focus:outline-none focus:ring-2 focus:ring-white ${
                  active
                    ? 'bg-white text-brand-700 shadow'
                    : 'bg-black/35 text-white hover:bg-black/55 border border-white/25'
                }`}
              >
                {term}
              </button>
            );
          })}
        </div>
      </div>

      {/* Caption & slide indicators */}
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
  );
}
