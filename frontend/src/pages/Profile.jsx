import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/axiosInstance.js';
import { Shield, LogOut, Check } from 'lucide-react';

export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const [socialOptIn, setSocialOptIn] = useState(user?.socialOptIn ?? true);
  const [toggling, setToggling]       = useState(false);
  const [msg, setMsg]                 = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const toggleSocialOptIn = async () => {
    const next = !socialOptIn;
    setToggling(true);
    setMsg('');
    try {
      await api.put('/users/me/settings', { socialOptIn: next });
      setSocialOptIn(next);
      updateUser({ socialOptIn: next });
      setMsg(next ? 'Chat enabled.' : 'Chat disabled. Others can no longer see or invite you.');
    } catch {
      setMsg('Failed to update. Please try again.');
    } finally {
      setToggling(false);
    }
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="page-heading">Profile</h1>

      {/* User card */}
      <div className="card p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-sm">
            <span className="text-2xl font-extrabold text-white">
              {user.name[0].toUpperCase()}
            </span>
          </div>
          <div>
            <p className="text-lg font-bold text-slate-900">{user.name}</p>
            {user.email && <p className="text-sm text-slate-500">{user.email}</p>}
            {user.phone && <p className="text-sm text-slate-500">{user.phone}</p>}
          </div>
        </div>
      </div>

      {/* Privacy */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50">
            <Shield className="h-4 w-4 text-brand-600" />
          </div>
          <h2 className="font-semibold text-slate-800">Privacy Settings</h2>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-800">Group Chat Participation</p>
            <p className="text-xs text-slate-500 mt-0.5 max-w-xs leading-relaxed">
              When off, you won't appear in suggested rooms and can't create or join group chats.
            </p>
          </div>
          <button
            onClick={toggleSocialOptIn}
            disabled={toggling}
            aria-checked={socialOptIn}
            role="switch"
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:ring-offset-2 ${
              socialOptIn ? 'bg-brand-600' : 'bg-slate-300'
            } disabled:opacity-60`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                socialOptIn ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {msg && (
          <p className={`mt-3 flex items-center gap-1.5 text-sm ${msg.startsWith('Failed') ? 'text-rose-600' : 'text-brand-700'}`}>
            <Check className="h-4 w-4" /> {msg}
          </p>
        )}
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="btn-danger gap-2"
      >
        <LogOut className="h-4 w-4" /> Sign Out
      </button>
    </div>
  );
}
