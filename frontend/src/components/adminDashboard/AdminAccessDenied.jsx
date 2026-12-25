import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function AdminAccessDenied({ user }) {
  return (
    <div className="mx-auto max-w-lg">
      <div className="card border-rose-200 bg-rose-50 p-10 text-center" role="alert">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-rose-600" aria-hidden="true" />
        <h1 className="text-xl font-bold text-rose-800">Permission denied</h1>
        <p className="mt-2 text-sm text-rose-700">
          {user
            ? 'This area is restricted to Traveltrove administrators.'
            : 'Please log in with an administrator account to access the Admin Dashboard.'}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3 flex-wrap">
          {!user && (
            <Link to="/login" state={{ from: '/admin' }} className="btn-primary">Log In</Link>
          )}
          <Link to="/" className={user ? 'btn-primary' : 'btn-secondary'}>Back to Guides</Link>
        </div>
      </div>
    </div>
  );
}
