import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Check, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { authService } from '../services/authService.js';
import { userService } from '../services/userService.js';
import { buildProfileFormState, extractApiError } from '../utils/format.js';
import ProfileHeaderCard from '../components/profile/ProfileHeaderCard.jsx';
import ProfileDetailsCard from '../components/profile/ProfileDetailsCard.jsx';

export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(user);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => buildProfileFormState(user));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const fresh = await authService.getMe();
        if (!active) return;
        setProfile(fresh);
        setForm(buildProfileFormState(fresh));
        updateUser(fresh);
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
  if (!current) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleStartEdit = () => {
    setForm(buildProfileFormState(current));
    setErrorMsg('');
    setSuccessMsg('');
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setForm(buildProfileFormState(current));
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
      const res = await userService.updateProfile({
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        ...(form.avatarUrl ? { avatarUrl: form.avatarUrl } : {}),
        preferences: { tripType: form.tripType },
      });
      setProfile(res.data);
      setForm(buildProfileFormState(res.data));
      updateUser(res.data);
      setEditing(false);
      setSuccessMsg('Profile details updated.');
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Failed to update profile. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="page-heading">Profile</h1>
        {!editing && (
          <button type="button" onClick={handleStartEdit} className="btn-primary btn-sm gap-1.5">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit Profile
          </button>
        )}
      </div>

      {successMsg && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      <ProfileHeaderCard user={current} onEditAvatar={!editing ? handleStartEdit : undefined} />

      <ProfileDetailsCard
        user={current}
        loadingProfile={loadingProfile}
        editing={editing}
        form={form}
        setForm={setForm}
        saving={saving}
        onSubmit={handleSubmit}
        onCancel={handleCancelEdit}
      />

      <button onClick={handleLogout} className="btn-danger gap-2">
        <LogOut className="h-4 w-4" aria-hidden="true" /> Sign Out
      </button>
    </div>
  );
}
