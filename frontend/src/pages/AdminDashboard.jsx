import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ShieldAlert, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import GuidesTab from '../components/admin/GuidesTab.jsx';
import ActivitiesTab from '../components/admin/ActivitiesTab.jsx';
import ItinerariesTab from '../components/admin/ItinerariesTab.jsx';
import ReviewsTab from '../components/admin/ReviewsTab.jsx';

const TABS = [
  'Guides & Destinations',
  'Activities & Places',
  'Itineraries',
  'All Reviews & Ratings',
];

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState(TABS[0]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const isAdmin = user?.role === 'admin';

  const { data: destinations } = useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn: () => api.get('/destinations', { params: { limit: 50 } }).then((r) => r.data.data),
    enabled: isAdmin,
  });

  const handleSuccess = (text) => {
    setErr('');
    setMsg(text);
    setTimeout(() => setMsg(''), 3500);
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-label="Checking permissions" />
      </div>
    );
  }

  if (!isAdmin) {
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Add, edit, and delete guides and itineraries; add destinations and activities; view all reviews and ratings.
        </p>
      </div>

      {msg && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {err}
        </div>
      )}

      <div className="overflow-x-auto">
        <div className="tab-nav w-fit" role="tablist" aria-label="Admin management sections">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`tab-btn whitespace-nowrap ${tab === t ? 'tab-active' : ''}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'Guides & Destinations' && (
        <GuidesTab destinations={destinations} onSuccess={handleSuccess} onError={setErr} />
      )}
      {tab === 'Activities & Places' && (
        <ActivitiesTab destinations={destinations} onSuccess={handleSuccess} onError={setErr} />
      )}
      {tab === 'Itineraries' && (
        <ItinerariesTab onSuccess={handleSuccess} onError={setErr} />
      )}
      {tab === 'All Reviews & Ratings' && <ReviewsTab />}
    </div>
  );
}
