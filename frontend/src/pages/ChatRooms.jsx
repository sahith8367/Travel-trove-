import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  MessageSquare, Plus, Users, Calendar, Loader2, Lock, Globe, Mail, LogOut, Check, Trash2,
} from 'lucide-react';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import CreateGroupModal from '../components/chat/CreateGroupModal.jsx';
import InviteRequiredModal from '../components/chat/InviteRequiredModal.jsx';

export default function ChatRooms() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState('All Groups');
  const [showCreate, setShowCreate] = useState(false);
  const [inviteModalGroup, setInviteModalGroup] = useState(null);
  const [joinErr, setJoinErr] = useState('');
  const [notice, setNotice] = useState('');

  const flashNotice = (text) => {
    setJoinErr('');
    setNotice(text);
    setTimeout(() => setNotice(''), 3500);
  };

  const { data: myRooms, isPending: myPending } = useQuery({
    queryKey: ['chatrooms', 'mine'],
    queryFn: () => api.get('/chatrooms/mine').then((r) => r.data.data),
    enabled: Boolean(user),
  });

  const { data: allRooms, isPending: allPending } = useQuery({
    queryKey: ['chatrooms', 'public'],
    queryFn: () => api.get('/chatrooms/public').then((r) => r.data.data),
  });

  const { data: invitations, isPending: invPending } = useQuery({
    queryKey: ['chatrooms', 'invitations'],
    queryFn: () => api.get('/chatrooms/invitations').then((r) => r.data.data),
    enabled: Boolean(user),
  });

  const { data: destData } = useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn: () => api.get('/destinations', { params: { limit: 50 } }).then((r) => r.data.data),
  });

  const refreshRooms = () => {
    qc.invalidateQueries({ queryKey: ['chatrooms'] });
    qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
  };

  const joinMutation = useMutation({
    mutationFn: (roomId) => api.post(`/chatrooms/${roomId}/join`).then((r) => r.data),
    onSuccess: (d) => {
      flashNotice(d?.message || 'Joined group successfully!');
      refreshRooms();
    },
    onError: (e, roomId) => {
      if (e.response?.status === 403) {
        const room = allRooms?.find((r) => r._id === roomId);
        if (room?.isPrivate) {
          setInviteModalGroup(room.name);
          return;
        }
      }
      setJoinErr(e.response?.data?.message || 'Join failed.');
    },
  });

  const acceptMutation = useMutation({
    mutationFn: (roomId) => api.post(`/chatrooms/${roomId}/accept-invite`).then((r) => r.data),
    onSuccess: (d) => {
      flashNotice(d?.message || 'Invitation accepted!');
      refreshRooms();
    },
    onError: (e) => setJoinErr(e.response?.data?.message || 'Could not accept invitation.'),
  });

  const declineMutation = useMutation({
    mutationFn: (roomId) => api.post(`/chatrooms/${roomId}/decline-invite`).then((r) => r.data),
    onSuccess: (d) => {
      flashNotice(d?.message || 'Invitation declined.');
      refreshRooms();
    },
    onError: (e) => setJoinErr(e.response?.data?.message || 'Could not decline invitation.'),
  });

  const leaveMutation = useMutation({
    mutationFn: (roomId) => api.post(`/chatrooms/${roomId}/leave`).then((r) => r.data),
    onSuccess: (d) => {
      flashNotice(d?.message || 'Left group.');
      refreshRooms();
    },
    onError: (e) => setJoinErr(e.response?.data?.message || 'Could not leave group.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (roomId) => api.delete(`/chatrooms/${roomId}`).then((r) => r.data),
    onSuccess: (d) => {
      flashNotice(d?.message || 'Group deleted.');
      refreshRooms();
    },
    onError: (e) => setJoinErr(e.response?.data?.message || 'Could not delete group.'),
  });

  const handleJoinClick = (room) => {
    setJoinErr('');
    if (room.isPrivate && !room.isPendingInvite) {
      setInviteModalGroup(room.name);
      return;
    }
    if (!user) {
      setJoinErr('Please log in to join this group.');
      return;
    }
    joinMutation.mutate(room._id);
  };

  const tabs = user ? ['All Groups', 'My Groups', 'Invitations'] : ['All Groups'];
  const inviteCount = invitations?.length ?? 0;

  return (
    <div>
      {showCreate && <CreateGroupModal destinations={destData} onClose={() => setShowCreate(false)} />}
      {inviteModalGroup && (
        <InviteRequiredModal groupName={inviteModalGroup} onClose={() => setInviteModalGroup(null)} />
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
        <p role="status" className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </p>
      )}
      {joinErr && (
        <p role="alert" className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {joinErr}
        </p>
      )}

      <div className="mb-6 overflow-x-auto">
        <div className="tab-nav w-fit" role="tablist">
          {tabs.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`tab-btn whitespace-nowrap ${tab === t ? 'tab-active' : ''}`}
            >
              {t}
              {t === 'Invitations' && inviteCount > 0 && (
                <span className="ml-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1.5 text-[11px] font-bold text-white">
                  {inviteCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {tab === 'All Groups' && (
        allPending ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : !allRooms?.length ? (
          <div className="empty-state">
            <p className="font-semibold text-slate-700">No travel groups available</p>
          </div>
        ) : (
          <div className="space-y-3">
            {allRooms.map((room) => (
              <div key={room._id} className="card p-4 flex items-center justify-between gap-4 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900">{room.name}</p>
                    <span className={room.isPrivate ? 'badge-warning' : 'badge-success'}>
                      {room.isPrivate
                        ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</>
                        : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
                    </span>
                    {room.isGroupAdmin && <span className="badge-brand">Admin</span>}
                    {room.destinationId?.name && <span className="badge-muted">{room.destinationId.name}</span>}
                  </div>
                  {room.description && <p className="text-xs text-slate-600 mt-1">{room.description}</p>}
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" aria-hidden="true" /> {room.totalMemberCount ?? room.members?.length ?? 0} members
                    </span>
                    {room.dateRangeStart && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {new Date(room.dateRangeStart).toLocaleDateString()} – {new Date(room.dateRangeEnd).toLocaleDateString()}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {room.isMember ? (
                    <Link to={`/chat/${room._id}`} className="btn-secondary btn-sm">Open Chat</Link>
                  ) : room.isPendingInvite ? (
                    <>
                      <button
                        onClick={() => acceptMutation.mutate(room._id)}
                        disabled={acceptMutation.isPending}
                        className="btn-primary btn-sm gap-1"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" /> Accept Invite
                      </button>
                      <button
                        onClick={() => declineMutation.mutate(room._id)}
                        disabled={declineMutation.isPending}
                        className="btn-secondary btn-sm"
                      >
                        Decline
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleJoinClick(room)}
                      disabled={joinMutation.isPending}
                      className={room.isPrivate ? 'btn-secondary btn-sm gap-1' : 'btn-primary btn-sm'}
                    >
                      {room.isPrivate && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                      Join Group
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'My Groups' && user && (
        myPending ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : !myRooms?.length ? (
          <div className="empty-state">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
              <MessageSquare className="h-7 w-7 text-brand-400" aria-hidden="true" />
            </div>
            <p className="font-semibold text-slate-700">No groups yet</p>
            <p className="mt-1 text-sm text-slate-500">Join a public group, accept an invitation, or create your own.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myRooms.map((room) => (
              <div key={room._id} className="card-hover flex items-center justify-between gap-4 p-4 flex-wrap">
                <Link to={`/chat/${room._id}`} className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100">
                    <MessageSquare className="h-5 w-5 text-brand-600" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-slate-900 truncate">{room.name}</p>
                      <span className={room.isPrivate ? 'badge-warning' : 'badge-success'}>
                        {room.isPrivate
                          ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</>
                          : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
                      </span>
                      {room.isGroupAdmin && <span className="badge-brand">Admin</span>}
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
                </Link>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to={`/chat/${room._id}`} className="badge-brand px-3 py-1.5">Open →</Link>
                  {room.isGroupAdmin ? (
                    <button
                      onClick={() => confirm(`Delete group "${room.name}" and all its messages? This cannot be undone.`) && deleteMutation.mutate(room._id)}
                      disabled={deleteMutation.isPending && deleteMutation.variables === room._id}
                      className="btn-secondary btn-sm border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete Group
                    </button>
                  ) : (
                    <button
                      onClick={() => confirm(`Leave "${room.name}"?`) && leaveMutation.mutate(room._id)}
                      disabled={leaveMutation.isPending}
                      className="btn-secondary btn-sm border-rose-200 text-rose-600 hover:bg-rose-50 gap-1"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Leave
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'Invitations' && user && (
        invPending ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : !invitations?.length ? (
          <div className="empty-state">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
              <Mail className="h-7 w-7 text-brand-400" aria-hidden="true" />
            </div>
            <p className="font-semibold text-slate-700">No pending invitations</p>
            <p className="mt-1 text-sm text-slate-500">
              When a group admin invites you to a group, it will appear here to accept or decline.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {invitations.map((room) => (
              <div key={room._id} className="card p-4 flex items-center justify-between gap-4 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900">{room.name}</p>
                    <span className={room.isPrivate ? 'badge-warning' : 'badge-success'}>
                      {room.isPrivate
                        ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</>
                        : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
                    </span>
                    {room.destinationId?.name && <span className="badge-muted">{room.destinationId.name}</span>}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Invited by {room.createdBy?.name ?? 'Group Admin'} · {room.totalMemberCount} member{room.totalMemberCount !== 1 ? 's' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => acceptMutation.mutate(room._id)}
                    disabled={acceptMutation.isPending}
                    className="btn-primary btn-sm gap-1"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" /> Accept
                  </button>
                  <button
                    onClick={() => declineMutation.mutate(room._id)}
                    disabled={declineMutation.isPending}
                    className="btn-secondary btn-sm"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
