import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MessageSquare, Plus, Users, Calendar, Loader2, AlertCircle, X, Lock, Globe } from 'lucide-react';

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function CreateRoomModal({ destinations, onClose }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const { register, handleSubmit, watch, formState: { isSubmitting } } = useForm({
    defaultValues: { isPrivate: false },
  });

  const onSubmit = async ({ destinationId, name, description, isPrivate, dateRangeStart, dateRangeEnd }) => {
    setErr('');
    if (dateRangeStart && dateRangeStart < todayISO()) {
      setErr('Trip start date cannot be before today.');
      return;
    }
    if (dateRangeStart && dateRangeEnd && dateRangeEnd < dateRangeStart) {
      setErr('Trip end date cannot be before the start date.');
      return;
    }
    try {
      await api.post('/chatrooms', {
        destinationId,
        name,
        description,
        isPrivate: Boolean(isPrivate),
        dateRangeStart,
        dateRangeEnd,
      });
      qc.invalidateQueries({ queryKey: ['chatrooms'] });
      onClose();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to create group.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="create-group-title">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="create-group-title" className="font-semibold text-slate-900">Create Travel Group</h2>
          <button onClick={onClose} aria-label="Close modal" className="rounded-lg p-1 hover:bg-slate-100 transition-colors">
            <X className="h-5 w-5 text-slate-400" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {err && (
            <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-sm text-rose-700">{err}</p>
          )}
          <div>
            <label className="label-xs">Destination</label>
            <select className="input-sm" {...register('destinationId', { required: true })}>
              <option value="">Select destination…</option>
              {destinations?.map((d) => <option key={d._id} value={d._id}>{d.name}, {d.country}</option>)}
            </select>
          </div>
          <div>
            <label className="label-xs">Group Name</label>
            <input className="input-sm" placeholder="e.g. Bali September Crew" {...register('name', { required: true })} />
          </div>
          <div>
            <label className="label-xs">Description</label>
            <textarea rows={2} className="input-sm resize-none" placeholder="Share your trip vibe and plans…" {...register('description')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-xs">Travel Start</label>
              <input type="date" min={todayISO()} className="input-sm" {...register('dateRangeStart', { required: true })} />
            </div>
            <div>
              <label className="label-xs">Travel End</label>
              <input type="date" min={watch('dateRangeStart') || todayISO()} className="input-sm" {...register('dateRangeEnd', { required: true })} />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" {...register('isPrivate')} />
            {watch('isPrivate') ? (
              <span className="flex items-center gap-1"><Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" /> Private group (invite-only)</span>
            ) : (
              <span className="flex items-center gap-1"><Globe className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Public group (anyone can join)</span>
            )}
          </label>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</> : 'Create Group'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ChatRooms() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState(user ? 'My Groups' : 'Public Groups');
  const [showCreate, setShowCreate] = useState(false);
  const [joinErr, setJoinErr] = useState('');
  const [notice, setNotice] = useState('');

  const { data: myRooms, isPending: myPending } = useQuery({
    queryKey: ['chatrooms', 'mine'],
    queryFn:  () => api.get('/chatrooms/mine').then((r) => r.data.data),
    enabled:  Boolean(user && user.socialOptIn !== false),
  });

  const { data: publicRooms, isPending: pubPending } = useQuery({
    queryKey: ['chatrooms', 'public'],
    queryFn:  () => api.get('/chatrooms/public').then((r) => r.data.data),
  });

  const { data: destData } = useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn:  () => api.get('/destinations', { params: { limit: 50 } }).then((r) => r.data.data),
  });

  const joinMutation = useMutation({
    mutationFn: (roomId) => api.post(`/chatrooms/${roomId}/join`).then((r) => r.data),
    onSuccess:  () => {
      setJoinErr('');
      setNotice('Joined group successfully!');
      setTimeout(() => setNotice(''), 3000);
      qc.invalidateQueries({ queryKey: ['chatrooms'] });
    },
    onError: (e) => setJoinErr(e.response?.data?.message || 'Join failed.'),
  });

  if (user && user.socialOptIn === false) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="card border-amber-200 bg-gradient-to-br from-amber-50 to-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
            <AlertCircle className="h-7 w-7 text-amber-600" aria-hidden="true" />
          </div>
          <h2 className="font-bold text-amber-900 text-lg mb-2">Travel Groups Disabled</h2>
          <p className="text-sm text-amber-700 mb-6 leading-relaxed">
            You've opted out of group chat participation. Enable it in your profile to join and create groups.
          </p>
          <Link to="/profile" className="btn-primary gap-2">Go to Profile Settings</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {showCreate && (
        <CreateRoomModal destinations={destData} onClose={() => setShowCreate(false)} />
      )}

      <div className="mb-6 flex items-center justify-between gap-3 flex-wrap">
        <h1 className="page-heading">Travel Groups</h1>
        {user ? (
          <button onClick={() => setShowCreate(true)} className="btn-primary gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" /> Create Group
          </button>
        ) : (
          <Link to="/login" className="btn-primary gap-1.5">Log in to Create or Join</Link>
        )}
      </div>

      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{notice}</p>
      )}
      {joinErr && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{joinErr}</p>
      )}

      <div className="mb-6">
        <div className="tab-nav w-fit" role="tablist">
          {(user ? ['My Groups', 'Public Groups'] : ['Public Groups']).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`tab-btn ${tab === t ? 'tab-active' : ''}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'My Groups' && user && (
        myPending ? (
          <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>
        ) : !myRooms?.length ? (
          <div className="empty-state">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
              <MessageSquare className="h-7 w-7 text-brand-400" aria-hidden="true" />
            </div>
            <p className="font-semibold text-slate-700">No groups yet</p>
            <p className="mt-1 text-sm text-slate-500">Join a public group or create your own.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myRooms.map((room) => (
              <Link key={room._id} to={`/chat/${room._id}`} className="card-hover flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100">
                    <MessageSquare className="h-5 w-5 text-brand-600" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-slate-900 truncate">{room.name}</p>
                      <span className={room.isPrivate ? 'badge-warning' : 'badge-success'}>
                        {room.isPrivate ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</> : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" aria-hidden="true" /> {room.members?.length ?? 0} members</span>
                      {room.dateRangeStart && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          {new Date(room.dateRangeStart).toLocaleDateString()} – {new Date(room.dateRangeEnd).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="badge-brand shrink-0">Open →</div>
              </Link>
            ))}
          </div>
        )
      )}

      {tab === 'Public Groups' && (
        pubPending ? (
          <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>
        ) : !publicRooms?.length ? (
          <div className="empty-state">
            <p className="font-semibold text-slate-700">No public groups available</p>
          </div>
        ) : (
          <div className="space-y-3">
            {publicRooms.map((room) => (
              <div key={room._id} className="card p-4 flex items-center justify-between gap-4 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900">{room.name}</p>
                    <span className="badge-success"><Globe className="h-3 w-3" aria-hidden="true" /> Public</span>
                    {room.destinationId?.name && <span className="badge-muted">{room.destinationId.name}</span>}
                  </div>
                  {room.description && <p className="text-xs text-slate-600 mt-1">{room.description}</p>}
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <Users className="h-3 w-3" aria-hidden="true" /> {room.totalMemberCount ?? room.members?.length ?? 0} members
                  </p>
                </div>
                {room.isMember ? (
                  <Link to={`/chat/${room._id}`} className="btn-secondary btn-sm shrink-0">Open Chat</Link>
                ) : user ? (
                  <button
                    onClick={() => joinMutation.mutate(room._id)}
                    disabled={joinMutation.isPending}
                    className="btn-primary btn-sm shrink-0"
                  >
                    Join Group
                  </button>
                ) : (
                  <Link to="/login" className="btn-secondary btn-sm shrink-0">Log in to Join</Link>
                )}
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
