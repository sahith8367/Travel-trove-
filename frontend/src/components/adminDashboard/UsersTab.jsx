import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Loader2, ShieldCheck, Search } from 'lucide-react';
import { useAdminUsers } from '../../hooks/useAdmin.js';
import { adminService } from '../../services/adminService.js';
import { TRIP_TYPE_OPTIONS } from '../../utils/constants.js';
import { extractApiError } from '../../utils/format.js';
import { formatShortDate } from '../../utils/date.js';
import Avatar from '../common/Avatar.jsx';

const EMPTY_USER = { name: '', email: '', phone: '', password: '', role: 'user', tripType: '' };

export default function UsersTab({ currentUserId, onSuccess, onError }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_USER);

  const { data: users = [], isPending } = useAdminUsers(search.trim());

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_USER);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
        preferences: { tripType: form.tripType },
        ...(form.password ? { password: form.password } : {}),
      };
      return editingId ? adminService.updateUser(editingId, payload) : adminService.createUser(payload);
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      onSuccess(res.message || (editingId ? 'User updated.' : 'User created.'));
      resetForm();
    },
    onError: (e) => onError(extractApiError(e, 'Could not save user.')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminService.deleteUser(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin'] });
      onSuccess(res.message || 'User deleted.');
    },
    onError: (e) => onError(extractApiError(e, 'Could not delete user.')),
  });

  const startEdit = (u) => {
    setEditingId(u._id);
    setForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      password: '',
      role: u.role || 'user',
      tripType: u.preferences?.tripType || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate();
        }}
        className="card p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-semibold text-slate-800">{editingId ? 'Edit User' : 'Add User'}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input className="input" placeholder="Full name *" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" type="email" placeholder="Email (or phone)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input" placeholder="Phone (or email)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input
            className="input"
            type="password"
            placeholder={editingId ? 'New password (optional)' : 'Password * (min 8 chars)'}
            required={!editingId}
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <select aria-label="User role" className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <select aria-label="Trip style" className="input" value={form.tripType} onChange={(e) => setForm({ ...form, tripType: e.target.value })}>
            {TRIP_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" disabled={saveMutation.isPending} className="btn-primary btn-sm gap-1.5">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {editingId ? 'Save User' : 'Create User'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn-secondary btn-sm">Cancel Edit</button>
          )}
        </div>
      </form>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          className="input pl-9"
          placeholder="Search users by name, email, phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isPending ? (
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      ) : users.length === 0 ? (
        <div className="empty-state py-10">
          <p className="font-semibold text-slate-700">No users found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {users.map((u) => {
            const isSelf = u._id === currentUserId;
            return (
              <div key={u._id} className="card p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={u.avatarUrl} name={u.name} size="md" />
                  <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900">{u.name}{isSelf ? ' (You)' : ''}</p>
                    <span className={u.role === 'admin' ? 'badge-brand' : 'badge-muted'}>
                      {u.role === 'admin' && <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
                      {u.role}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {u.email || u.phone || 'No contact'}
                    {u.email && u.phone ? ` · ${u.phone}` : ''}
                    {u.createdAt ? ` · Joined ${formatShortDate(u.createdAt)}` : ''}
                  </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => startEdit(u)} className="btn-secondary btn-sm gap-1">
                    <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                  </button>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => confirm(`Delete user "${u.name}" and their itineraries, reviews, and messages?`) && deleteMutation.mutate(u._id)}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${u.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
