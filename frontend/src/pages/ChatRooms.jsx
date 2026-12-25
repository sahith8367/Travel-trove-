import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useNotice } from '../hooks/useNotice.js';
import { useDestinationOptions } from '../hooks/useDestinations.js';
import {
  usePublicChatRooms,
  useMyChatRooms,
  useMyInvitations,
  useChatRoomActions,
} from '../hooks/useChat.js';
import { chatService } from '../services/chatService.js';
import { extractApiError } from '../utils/format.js';
import CreateGroupModal from '../components/chatRooms/CreateGroupModal.jsx';
import InviteRequiredModal from '../components/chatRooms/InviteRequiredModal.jsx';
import AllGroupsTab from '../components/chatRooms/AllGroupsTab.jsx';
import MyGroupsTab from '../components/chatRooms/MyGroupsTab.jsx';
import InvitationsTab from '../components/chatRooms/InvitationsTab.jsx';

export default function ChatRooms() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState('All Groups');
  const [showCreate, setShowCreate] = useState(false);
  const [inviteModalGroup, setInviteModalGroup] = useState(null);
  const [joinErr, setJoinErr] = useState('');
  const { notice, showNotice } = useNotice(3500);

  const flashNotice = (text) => {
    setJoinErr('');
    showNotice(text);
  };

  const { data: myRooms, isPending: myPending } = useMyChatRooms(Boolean(user));
  const { data: allRooms, isPending: allPending } = usePublicChatRooms();
  const { data: invitations, isPending: invPending } = useMyInvitations(Boolean(user));
  const { data: destData } = useDestinationOptions();

  const refreshRooms = () => {
    qc.invalidateQueries({ queryKey: ['chatrooms'] });
    qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
  };

  const joinMutation = useMutation({
    mutationFn: (roomId) => chatService.joinRoom(roomId),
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
      setJoinErr(extractApiError(e, 'Join failed.'));
    },
  });

  const acceptMutation = useMutation({
    mutationFn: (roomId) => chatService.acceptInvite(roomId),
    onSuccess: (d) => {
      flashNotice(d?.message || 'Invitation accepted!');
      refreshRooms();
    },
    onError: (e) => setJoinErr(extractApiError(e, 'Could not accept invitation.')),
  });

  const declineMutation = useMutation({
    mutationFn: (roomId) => chatService.declineInvite(roomId),
    onSuccess: (d) => {
      flashNotice(d?.message || 'Invitation declined.');
      refreshRooms();
    },
    onError: (e) => setJoinErr(extractApiError(e, 'Could not decline invitation.')),
  });

  const { leaveMutation, deleteMutation } = useChatRoomActions(null, {
    onRoomRemoved: (d, action) => {
      flashNotice(d?.message || (action === 'deleted' ? 'Group deleted.' : 'Left group.'));
    },
    onError: (e, fallback) => setJoinErr(extractApiError(e, fallback)),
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
        <AllGroupsTab
          rooms={allRooms}
          isPending={allPending}
          onJoin={handleJoinClick}
          onAccept={(id) => acceptMutation.mutate(id)}
          onDecline={(id) => declineMutation.mutate(id)}
          joinPending={joinMutation.isPending}
          acceptPending={acceptMutation.isPending}
          declinePending={declineMutation.isPending}
        />
      )}

      {tab === 'My Groups' && user && (
        <MyGroupsTab
          rooms={myRooms}
          isPending={myPending}
          onLeave={(id) => leaveMutation.mutate(id)}
          onDelete={(id) => deleteMutation.mutate(id)}
          leavePending={leaveMutation.isPending}
          deletingRoomId={deleteMutation.isPending ? deleteMutation.variables : null}
        />
      )}

      {tab === 'Invitations' && user && (
        <InvitationsTab
          invitations={invitations}
          isPending={invPending}
          onAccept={(id) => acceptMutation.mutate(id)}
          onDecline={(id) => declineMutation.mutate(id)}
          acceptPending={acceptMutation.isPending}
          declinePending={declineMutation.isPending}
        />
      )}
    </div>
  );
}
