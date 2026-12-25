import { useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useNotice } from '../hooks/useNotice.js';
import { useDestinationOptions } from '../hooks/useDestinations.js';
import { ADMIN_TABS } from '../utils/constants.js';
import AdminAccessDenied from '../components/adminDashboard/AdminAccessDenied.jsx';
import OverviewTab from '../components/adminDashboard/OverviewTab.jsx';
import UsersTab from '../components/adminDashboard/UsersTab.jsx';
import GuidesTab from '../components/adminDashboard/GuidesTab.jsx';
import ActivitiesTab from '../components/adminDashboard/ActivitiesTab.jsx';
import ItinerariesTab from '../components/adminDashboard/ItinerariesTab.jsx';
import ReviewsTab from '../components/adminDashboard/ReviewsTab.jsx';

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState(ADMIN_TABS[0]);
  const { notice: msg, showNotice } = useNotice(3500);
  const [err, setErr] = useState('');

  const isAdmin = user?.role === 'admin';
  const { data: destinations } = useDestinationOptions(isAdmin);

  const handleSuccess = (text) => {
    setErr('');
    showNotice(text);
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-label="Checking permissions" />
      </div>
    );
  }

  if (!isAdmin) {
    return <AdminAccessDenied user={user} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-heading">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage users, destination guides, places, itineraries, and reviews.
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
          {ADMIN_TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => { setErr(''); setTab(t); }}
              className={`tab-btn whitespace-nowrap ${tab === t ? 'tab-active' : ''}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'Overview' && <OverviewTab onSelectTab={setTab} />}
      {tab === 'Users' && <UsersTab currentUserId={user._id} onSuccess={handleSuccess} onError={setErr} />}
      {tab === 'Guides & Destinations' && (
        <GuidesTab destinations={destinations} onSuccess={handleSuccess} onError={setErr} />
      )}
      {tab === 'Activities & Places' && (
        <ActivitiesTab destinations={destinations} onSuccess={handleSuccess} onError={setErr} />
      )}
      {tab === 'Itineraries' && (
        <ItinerariesTab onSuccess={handleSuccess} onError={setErr} />
      )}
      {tab === 'Reviews & Ratings' && (
        <ReviewsTab onSuccess={handleSuccess} onError={setErr} />
      )}
    </div>
  );
}
