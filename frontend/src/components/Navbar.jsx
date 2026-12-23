import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';

export default function Navbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${isActive
      ? 'bg-brand-50 text-brand-700 font-semibold'
      : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur-sm transition-all duration-200 ${scrolled ? 'shadow-md' : 'border-b border-slate-200'
        }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-brand-700 focus:px-3 focus:py-1.5 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>
      <nav aria-label="Main navigation" className="flex w-full items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-10 flex-wrap">
        <NavLink
          to="/"
          aria-label="TravelTrove Home"
          className="inline-flex items-center rounded-lg py-1 transition-opacity hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
        >
          <BrandLogo size="md" />
        </NavLink>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <NavLink to="/" end className={cls}>Guides</NavLink>
          <NavLink to="/itineraries/new" className={cls}>Plan Trip</NavLink>
          <NavLink to="/chat" className={cls}>Travel Groups</NavLink>

          {user ? (
            <>
              <NavLink to="/itineraries" className={cls}>Itineraries</NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={cls}>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Admin
                  </span>
                </NavLink>
              )}
              <NavLink to="/profile" className={cls}>
                <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700" aria-hidden="true">
                  {(user.name?.[0] ?? '?').toUpperCase()}
                </span>
                {user.name?.split(' ')[0] ?? 'Profile'}
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/login" className={cls}>Login</NavLink>
              <NavLink to="/signup" className="ml-1 btn-primary btn-sm">Sign Up</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
