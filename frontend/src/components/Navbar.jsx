import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LogOut, Compass } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const cls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm transition-colors ${
      isActive
        ? 'bg-brand-50 text-brand-700 font-semibold'
        : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur-sm transition-all duration-200 ${
        scrolled ? 'shadow-md' : 'border-b border-slate-200'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <NavLink to="/" className="flex items-center gap-1.5 text-lg font-bold tracking-tight">
          <Compass className="h-5 w-5 text-brand-600" />
          <span className="bg-gradient-to-r from-brand-700 to-brand-400 bg-clip-text text-transparent">
            TravelTrove
          </span>
        </NavLink>

        <div className="flex items-center gap-0.5 flex-wrap">
          {user ? (
            <>
              <NavLink to="/"            end className={cls}>Home</NavLink>
              <NavLink to="/itineraries" className={cls}>Itineraries</NavLink>
              <NavLink to="/bookings"    className={cls}>Bookings</NavLink>
              <NavLink to="/chat"        className={cls}>Chat</NavLink>
              <NavLink to="/profile"     className={cls}>
                <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {(user.name?.[0] ?? '?').toUpperCase()}
                </span>
                {user.name?.split(' ')[0] ?? 'Profile'}
              </NavLink>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="ml-1 rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login"  className={cls}>Login</NavLink>
              <NavLink
                to="/signup"
                className="ml-1 btn-primary btn-sm"
              >
                Sign Up
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
