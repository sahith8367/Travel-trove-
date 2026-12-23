import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Lock, X, LogIn, UserPlus } from 'lucide-react';

export default function AuthPromptModal({ onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const returnPath = window.location.pathname + window.location.search;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <h2 id="auth-modal-title" className="mt-4 text-xl font-bold text-slate-900">
          Please log in to save your itinerary
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Create a free Traveltrove account or log in to save your custom trip plan, access it from any device, and share it with friends.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Link to="/login" state={{ from: returnPath }} className="btn-primary flex-1 gap-2">
            <LogIn className="h-4 w-4" aria-hidden="true" /> Log In
          </Link>
          <Link to="/signup" state={{ from: returnPath }} className="btn-secondary flex-1 gap-2">
            <UserPlus className="h-4 w-4" aria-hidden="true" /> Create Account
          </Link>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full text-center text-xs font-medium text-slate-500 hover:text-slate-700"
        >
          Continue planning as visitor
        </button>
      </div>
    </div>
  );
}
