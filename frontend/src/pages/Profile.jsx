import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/axiosInstance.js';
import {
  User, Mail, Phone, Calendar, Users,
  Pencil, Check, X, Loader2, LogOut, ShieldCheck,
  UserCheck, Copy, Eye, Edit2, Map,
} from 'lucide-react';

const TRIP_TYPE_OPTIONS = [
  { value: '', label: 'Not specified' },
  { value: 'solo', label: 'Solo' },
  { value: 'couple', label: 'Couple' },
  { value: 'family', label: 'Family' },
  { value: 'friends', label: 'Friends' },
];

const toFormState = (u) => ({
  name: u?.name || '',
  email: u?.email || '',
  phone: u?.phone || '',
  tripType: u?.preferences?.tripType || '',
});

const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : '');

export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [profile, setProfile] = useState(user);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [editing, setEditing] = useState(false);
  const [activityTab, setActivityTab] = useState('followed');
  const [form, setForm] = useState(() => toFormState(user));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { data: followedItineraries = [], isPending: followedLoading } = useQuery({
    queryKey: ['itineraries', 'following'],
    queryFn: () => api.get('/itineraries/following').then((r) => r.data.data ?? []),
    enabled: Boolean(user),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: clonedItineraries = [], isPending: clonedLoading } = useQuery({
    queryKey: ['itineraries', 'cloned'],
    queryFn: () => api.get('/itineraries/cloned').then((r) => r.data.data ?? []),
    enabled: Boolean(user),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const unfollowMutation = useMutation({
    mutationFn: (itinId) => api.post(`/itineraries/${itinId}/follow`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['destination'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
    },
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (!active) return;
        setProfile(data.data);
        setForm(toFormState(data.data));
        updateUser(data.data);
      } catch {
        // Fall back to cached AuthContext user if refresh fails.
      } finally {
        if (active) setLoadingProfile(false);
      }
    })();
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = profile || user;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleStartEdit = () => {
    setForm(toFormState(current));
    setErrorMsg('');
    setSuccessMsg('');
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setForm(toFormState(current));
    setErrorMsg('');
    setEditing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedPhone = form.phone.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Name must be at least 2 characters.');
      return;
    }
    if (!trimmedEmail && !trimmedPhone) {
      setErrorMsg('Please provide at least an email address or a phone number.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put('/users/me', {
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        preferences: {
          tripType: form.tripType,
        },
      });
      setProfile(data.data);
      setForm(toFormState(data.data));
      updateUser(data.data);
      setEditing(false);
      setSuccessMsg('Profile details updated.');
    } catch (err) {
      const resData = err.response?.data;
      const fieldMsg = resData?.errors?.map((item) => item.msg).join(' ');
      setErrorMsg(fieldMsg || resData?.message || 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!current) return null;

  const memberSince = current.createdAt
    ? new Date(current.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="page-heading">Profile</h1>
        {!editing && (
          <button
            type="button"
            onClick={handleStartEdit}
            className="btn-primary btn-sm gap-1.5"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Profile
          </button>
        )}
      </div>

      {successMsg && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Header Card */}
      <div className="card p-6">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-sm">
            <span className="text-2xl font-extrabold text-white" aria-hidden="true">
              {(current.name?.[0] ?? '?').toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-lg font-bold text-slate-900 truncate">{current.name}</p>
              <span className="badge-brand capitalize">
                {current.role === 'admin' && <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
                {current.role === 'admin' ? 'Administrator' : 'Traveler'}
              </span>
            </div>
            {current.email && <p className="mt-0.5 text-sm text-slate-500 truncate">{current.email}</p>}
            {memberSince && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Member since {memberSince}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Profile Details (View) or Edit Form */}
      <div className="card p-6">
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
              <User className="h-4 w-4 text-brand-600" aria-hidden="true" />
            </div>
            <h2 className="font-semibold text-slate-800">
              {editing ? 'Edit Profile Details' : 'Profile Details'}
            </h2>
          </div>
          {loadingProfile && <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-label="Loading profile" />}
        </div>

        {!editing ? (
          <div className="space-y-6">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-sand-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <User className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" /> Full Name
                </dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">{current.name}</dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-sand-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Mail className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" /> Email Address
                </dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900 break-all">
                  {current.email || <span className="font-normal text-slate-400">Not set</span>}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-sand-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Phone className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" /> Phone Number
                </dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">
                  {current.phone || <span className="font-normal text-slate-400">Not set</span>}
                </dd>
              </div>

              <div className="rounded-xl border border-slate-100 bg-sand-50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Users className="h-3.5 w-3.5 text-accent-600" aria-hidden="true" /> Trip Style
                </dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">
                  {current.preferences?.tripType
                    ? capitalize(current.preferences.tripType)
                    : <span className="font-normal text-slate-400">Not specified</span>}
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="profile-name" className="label">Full Name</label>
                <input
                  id="profile-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Your full name"
                  required
                  minLength={2}
                  maxLength={80}
                />
              </div>

              <div>
                <label htmlFor="profile-email" className="label">
                  Email Address <span className="font-normal text-slate-400">(or phone)</span>
                </label>
                <input
                  id="profile-email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="label">
                  Phone Number <span className="font-normal text-slate-400">(or email)</span>
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+919800000001"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-trip-type" className="label">Trip Style</label>
                <select
                  id="profile-trip-type"
                  className="input"
                  value={form.tripType}
                  onChange={(e) => setForm((p) => ({ ...p, tripType: e.target.value }))}
                >
                  {TRIP_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary gap-1.5"
              >
                {saving ? (
                  <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Saving…</>
                ) : (
                  <><Check className="h-4 w-4" aria-hidden="true" /> Save Changes</>
                )}
              </button>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="btn-secondary gap-1.5"
              >
                <X className="h-4 w-4" aria-hidden="true" /> Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Followed & Cloned Itineraries */}
      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
              <Map className="h-4 w-4 text-brand-600" aria-hidden="true" />
            </div>
            <h2 className="font-semibold text-slate-800">My Itineraries</h2>
          </div>

          <div className="tab-nav" role="tablist" aria-label="Profile itinerary lists">
            <button
              type="button"
              role="tab"
              aria-selected={activityTab === 'followed'}
              onClick={() => setActivityTab('followed')}
              className={`tab-btn whitespace-nowrap px-3 py-1.5 text-xs ${activityTab === 'followed' ? 'tab-active' : ''}`}
            >
              <UserCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
              Followed ({followedItineraries.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activityTab === 'cloned'}
              onClick={() => setActivityTab('cloned')}
              className={`tab-btn whitespace-nowrap px-3 py-1.5 text-xs ${activityTab === 'cloned' ? 'tab-active' : ''}`}
            >
              <Copy className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
              Cloned ({clonedItineraries.length})
            </button>
          </div>
        </div>

        {activityTab === 'followed' ? (
          followedLoading ? (
            <div className="flex h-24 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            </div>
          ) : followedItineraries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-sand-50 px-4 py-8 text-center">
              <p className="text-sm font-medium text-slate-600">No followed itineraries yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Click Follow on any itinerary to track it here and unlock reviews for its destination guide.
              </p>
              <Link to="/" className="btn-secondary btn-sm mt-3">Explore Guides</Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {followedItineraries.map((it) => {
                const thumb = it.image || it.destinationId?.images?.[0] || '';
                return (
                  <li key={it._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      {thumb ? (
                        <Link to={`/itineraries/${it._id}`} className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                          <img src={thumb} alt={it.title} className="h-full w-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                        </Link>
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50">
                          <Map className="h-5 w-5 text-brand-400" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link to={`/itineraries/${it._id}`} className="block truncate text-sm font-semibold text-slate-900 hover:text-brand-700">
                          {it.title}
                        </Link>
                        <p className="truncate text-xs text-slate-500">
                          {it.destinationId?.name ?? 'Destination'}
                          {it.ownerId?.name ? ` · by ${it.ownerId.name}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Link
                        to={`/itineraries/${it._id}`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                        aria-label={`View ${it.title}`}
                        title="View"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        disabled={unfollowMutation.isPending && unfollowMutation.variables === it._id}
                        onClick={() => unfollowMutation.mutate(it._id)}
                        className="btn-secondary btn-sm text-xs"
                      >
                        Unfollow
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : clonedLoading ? (
          <div className="flex h-24 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          </div>
        ) : clonedItineraries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-sand-50 px-4 py-8 text-center">
            <p className="text-sm font-medium text-slate-600">No cloned itineraries yet</p>
            <p className="mt-1 text-xs text-slate-400">
              Click Clone on any itinerary to customize your own copy and review its destination guide.
            </p>
            <Link to="/" className="btn-secondary btn-sm mt-3">Explore Guides</Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {clonedItineraries.map((it) => {
              const thumb = it.image || it.destinationId?.images?.[0] || '';
              return (
                <li key={it._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3 min-w-0">
                    {thumb ? (
                      <Link to={`/itineraries/${it._id}`} className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <img src={thumb} alt={it.title} className="h-full w-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                      </Link>
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50">
                        <Copy className="h-5 w-5 text-brand-400" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <Link to={`/itineraries/${it._id}`} className="block truncate text-sm font-semibold text-slate-900 hover:text-brand-700">
                        {it.title}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        {it.destinationId?.name ?? 'Destination'}
                        {it.clonedFrom?.title ? ` · cloned from ${it.clonedFrom.title}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      to={`/itineraries/${it._id}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                      aria-label={`View ${it.title}`}
                      title="View"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to={`/itineraries/${it._id}/edit`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                      aria-label={`Edit ${it.title}`}
                      title="Edit"
                    >
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="btn-danger gap-2"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" /> Sign Out
      </button>
    </div>
  );
}
