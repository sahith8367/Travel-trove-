import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MessageSquare, Plus, Users, Calendar, Loader2, AlertCircle, X } from 'lucide-react';

function CreateRoomModal({ destinations, onClose }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();

  const onSubmit = async ({ destinationId, name, dateRangeStart, dateRangeEnd }) => {
    setErr('');
    try {
      await api.post('/chatrooms', { destinationId, name, dateRangeStart, dateRangeEnd });
      qc.invalidateQueries({ queryKey: ['chatrooms', 'mine'] });
      onClose();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to create room.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold text-slate-900">Create Group Chat</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 transition-colors">
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {err && (
            <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-sm text-rose-700">{err}</p>
          )}
          <div>
            <label className="label-xs">Destination</label>
            <select className="input-sm" {...register('destinationId', { required: true })}>
              <option value="">Select destination…</option>
              {destinations?.map((d) => <option key={d._id} value={d._id}>{d.name}, {d.country}</option>)}
            </select>
          </div>
          <div>
            <label className="label-xs">Room Name</label>
            <input className="input-sm" placeholder="e.g. Bali September Crew" {...register('name', { required: true })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-xs">Travel Start</label>
              <input type="date" className="input-sm" {...register('dateRangeStart', { required: true })} />
            </div>
            <div>
              <label className="label-xs">Travel End</label>
              <input type="date" className="input-sm" {...register('dateRangeEnd', { required: true })} />
            </div>
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</> : 'Create Room'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ChatRooms() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [joinErr, setJoinErr] = useState('');

  const { data: myRooms, isPending } = useQuery({
    queryKey: ['chatrooms', 'mine'],
    queryFn:  () => api.get('/chatrooms/mine').then((r) => r.data.data),
  });

  const { data: destData } = useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn:  () => api.get('/destinations', { params: { limit: 50 } }).then((r) => r.data.data),
  });

  const joinMutation = useMutation({
    mutationFn: (roomId) => api.post(`/chatrooms/${roomId}/join`).then((r) => r.data),
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['chatrooms', 'mine'] }); setJoinErr(''); },
    onError:    (e) => setJoinErr(e.response?.data?.message || 'Join failed.'),
  });

  if (!user?.socialOptIn) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="card border-amber-200 bg-gradient-to-br from-amber-50 to-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
            <AlertCircle className="h-7 w-7 text-amber-600" />
          </div>
          <h2 className="font-bold text-amber-900 text-lg mb-2">Chat is Disabled</h2>
          <p className="text-sm text-amber-700 mb-6 leading-relaxed">
            You've opted out of group chat participation. Enable it in your profile to join and create rooms.
          </p>
          <Link to="/profile" className="btn-primary gap-2">
            Go to Profile Settings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {showCreate && (
        <CreateRoomModal destinations={destData} onClose={() => setShowCreate(false)} />
      )}

      <div className="mb-6 flex items-center justify-between">
        <h1 className="page-heading">Group Chat</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="btn-primary gap-1.5"
        >
          <Plus className="h-4 w-4" /> Create Room
        </button>
      </div>

      {joinErr && (
        <p className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{joinErr}</p>
      )}

      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">My Rooms</h2>

      {isPending ? (
        <div className="flex h-32 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        </div>
      ) : !myRooms?.length ? (
        <div className="empty-state">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
            <MessageSquare className="h-7 w-7 text-brand-400" />
          </div>
          <p className="font-semibold text-slate-700">No rooms yet</p>
          <p className="mt-1 text-sm text-slate-500">Create a room to start chatting with fellow travellers.</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary mt-5 gap-1.5">
            <Plus className="h-4 w-4" /> Create your first room
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {myRooms.map((room) => (
            <Link
              key={room._id}
              to={`/chat/${room._id}`}
              className="card-hover flex items-center justify-between gap-4 p-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100">
                  <MessageSquare className="h-5 w-5 text-brand-600" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">{room.name}</p>
                  <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" /> {room.members?.length ?? 0} members
                    </span>
                    {room.dateRangeStart && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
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
      )}
    </div>
  );
}
