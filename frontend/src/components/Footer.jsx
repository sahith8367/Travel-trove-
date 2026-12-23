import { Link } from 'react-router-dom';
import { Compass, MapPin, Mail, Globe } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 w-full border-t border-slate-200 bg-white">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand column */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 text-lg font-bold tracking-tight">
              <Compass className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <span className="bg-gradient-to-r from-brand-700 to-brand-400 bg-clip-text text-transparent">
                Traveltrove
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-600">
              Adventure-focused travel planning for every budget and experience level. Discover guides, craft custom itineraries, and connect with fellow travellers worldwide.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Globe className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <span>30+ curated destination guides</span>
            </div>
          </div>

          {/* Explore column */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900">
              Explore
            </h2>
            <nav aria-label="Footer explore links" className="flex flex-col gap-3 text-sm text-slate-600">
              <Link to="/" className="w-fit hover:text-brand-700 transition-colors focus:outline-none focus:underline">
                Destination Guides
              </Link>
              <Link to="/itineraries/new" className="w-fit hover:text-brand-700 transition-colors focus:outline-none focus:underline">
                Plan a Trip
              </Link>
              <Link to="/chat" className="w-fit hover:text-brand-700 transition-colors focus:outline-none focus:underline">
                Travel Groups
              </Link>
            </nav>
          </div>

          {/* Account column */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900">
              Account
            </h2>
            <nav aria-label="Footer account links" className="flex flex-col gap-3 text-sm text-slate-600">
              <Link to="/itineraries" className="w-fit hover:text-brand-700 transition-colors focus:outline-none focus:underline">
                My Itineraries & Favourites
              </Link>
              <Link to="/bookings" className="w-fit hover:text-brand-700 transition-colors focus:outline-none focus:underline">
                My Bookings
              </Link>
              <Link to="/profile" className="w-fit hover:text-brand-700 transition-colors focus:outline-none focus:underline">
                Profile Settings
              </Link>
            </nav>
          </div>

          {/* Contact / Highlights column */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Travel Info
            </h2>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                <span>Popular picks: Bali, Japan, Santorini, Swiss Alps & Beaches</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                <span>support@traveltrove.example</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {year} Traveltrove. All rights reserved.</p>
          <p>Built for explorers across every budget and skill level.</p>
        </div>
      </div>
    </footer>
  );
}
