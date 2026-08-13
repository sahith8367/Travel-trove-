import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <Compass className="mb-6 h-16 w-16 text-brand-200" />
      <h1 className="text-8xl font-black tracking-tighter text-brand-100 select-none">404</h1>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Page not found</h2>
      <p className="mt-3 max-w-sm text-sm text-slate-500">
        Looks like you've ventured off the map. This page doesn't exist or may have been moved.
      </p>
      <Link to="/" className="btn-primary mt-8 gap-2">
        <Home className="h-4 w-4" /> Back to Home
      </Link>
    </div>
  );
}
