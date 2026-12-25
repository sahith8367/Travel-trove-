import { User, Mail, Phone, Users, Check, X, Loader2 } from 'lucide-react';
import { TRIP_TYPE_OPTIONS, AVATAR_OPTIONS } from '../../utils/constants.js';
import { capitalize } from '../../utils/format.js';
import Avatar from '../common/Avatar.jsx';

export default function ProfileDetailsCard({
  user,
  loadingProfile,
  editing,
  form,
  setForm,
  saving,
  onSubmit,
  onCancel,
}) {
  const fields = [
    { label: 'Full Name', Icon: User, iconCls: 'text-brand-600', value: user.name },
    { label: 'Email Address', Icon: Mail, iconCls: 'text-brand-600', value: user.email, fallback: 'Not set', valueCls: 'break-all' },
    { label: 'Phone Number', Icon: Phone, iconCls: 'text-brand-600', value: user.phone, fallback: 'Not set' },
    {
      label: 'Trip Style',
      Icon: Users,
      iconCls: 'text-accent-600',
      value: user.preferences?.tripType ? capitalize(user.preferences.tripType) : '',
      fallback: 'Not specified',
    },
  ];

  return (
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
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map(({ label, Icon, iconCls, value, fallback, valueCls = '' }) => (
            <div key={label} className="rounded-xl border border-slate-100 bg-sand-50 p-3.5">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Icon className={`h-3.5 w-3.5 ${iconCls}`} aria-hidden="true" /> {label}
              </dt>
              <dd className={`mt-1 text-sm font-semibold text-slate-900 ${valueCls}`}>
                {value || <span className="font-normal text-slate-400">{fallback}</span>}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div className="space-y-2.5 pb-4 border-b border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <span className="label mb-0">Choose Avatar</span>
              <span className="text-xs text-slate-400">50 avatars available</span>
            </div>
            <div className="flex items-center gap-3 mb-2">
              <Avatar src={form.avatarUrl || user.avatarUrl} name={form.name || user.name} size="lg" />
              <p className="text-xs text-slate-500">
                Select any display picture below and click <strong>Save Changes</strong> to update your profile.
              </p>
            </div>
            <div
              role="radiogroup"
              aria-label="Choose profile avatar"
              className="grid max-h-56 grid-cols-5 gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-sand-50 p-2.5 sm:grid-cols-8 md:grid-cols-10"
            >
              {AVATAR_OPTIONS.map((opt) => {
                const selected = (form.avatarUrl || user.avatarUrl) === opt.url;
                return (
                  <button
                    key={opt.url}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`Select ${opt.label}`}
                    onClick={() => setForm((p) => ({ ...p, avatarUrl: opt.url }))}
                    className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                      selected
                        ? 'border-brand-600 ring-2 ring-brand-500/30 scale-105'
                        : 'border-transparent hover:border-brand-300'
                    }`}
                  >
                    <img src={opt.url} alt={opt.label} className="h-full w-full object-cover" loading="lazy" />
                    {selected && (
                      <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-600 text-white shadow">
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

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
            <button type="submit" disabled={saving} className="btn-primary gap-1.5">
              {saving ? (
                <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Saving…</>
              ) : (
                <><Check className="h-4 w-4" aria-hidden="true" /> Save Changes</>
              )}
            </button>
            <button type="button" onClick={onCancel} disabled={saving} className="btn-secondary gap-1.5">
              <X className="h-4 w-4" aria-hidden="true" /> Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
