import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useMyItineraries } from '../hooks/useItineraries.js';
import {
  appendMessageToCache,
  useChatRoom,
  useChatMessages,
  useSendMessageMutation,
  useChatRoomActions,
} from '../hooks/useChat.js';
import { chatService } from '../services/chatService.js';
import { extractApiError } from '../utils/format.js';
import ChatHeader from '../components/chatRoom/ChatHeader.jsx';
import InvitePanel from '../components/chatRoom/InvitePanel.jsx';
import MembersPanel from '../components/chatRoom/MembersPanel.jsx';
import SharePlanPanel from '../components/chatRoom/SharePlanPanel.jsx';
import ChatMessageList from '../components/chatRoom/ChatMessageList.jsx';
import ChatInput from '../components/chatRoom/ChatInput.jsx';

export default function ChatRoom() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [input, setInput] = useState('');
  const [chatErr, setChatErr] = useState('');
  const [shareErr, setShareErr] = useState('');
  const [sharing, setSharing] = useState(false);
  const [panel, setPanel] = useState(''); // '', 'invite', 'members', 'share'
  const bottomRef = useRef(null);

  const togglePanel = (name) => {
    setShareErr('');
    setPanel((cur) => (cur === name ? '' : name));
  };

  const { data: roomData, isError: roomError, error: roomErrObj } = useChatRoom(roomId);
  const { data: myItineraries } = useMyItineraries(panel === 'share');
  const { data: historyData, isPending: historyLoading } = useChatMessages(roomId, Boolean(roomData) && !roomError);

  const goToRooms = useCallback(() => navigate('/chat'), [navigate]);
  const handleError = useCallback((e, fallback) => setChatErr(extractApiError(e, fallback)), []);

  const sendMutation = useSendMessageMutation(roomId, {
    onSuccess: () => setChatErr(''),
    onError: handleError,
  });

  const { leaveMutation, deleteMutation, removeMemberMutation } = useChatRoomActions(roomId, {
    onRoomRemoved: goToRooms,
    onError: handleError,
  });

  const messages = useMemo(
    () => (historyData?.data ? historyData.data.slice().reverse() : []),
    [historyData]
  );

  const lastMessageId = messages[messages.length - 1]?._id;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, lastMessageId]);

  const sendMessage = () => {
    const text = input.trim();
    if (!text || sendMutation.isPending) return;
    setChatErr('');
    sendMutation.mutate(text, { onSuccess: () => setInput('') });
  };

  const sharePlan = async (itin) => {
    if (sharing) return;
    setShareErr('');
    setSharing(true);
    try {
      const res = await chatService.shareItinerary(roomId, itin._id);
      appendMessageToCache(qc, roomId, res?.data);
      setPanel('');
    } catch (err) {
      setShareErr(extractApiError(err, 'Could not share travel plan.'));
    } finally {
      setSharing(false);
    }
  };

  if (roomError) {
    return (
      <div className="mx-auto max-w-md card border-rose-200 bg-rose-50 p-8 text-center" role="alert">
        <Lock className="mx-auto mb-3 h-8 w-8 text-rose-600" aria-hidden="true" />
        <h1 className="text-lg font-bold text-rose-800">Access denied</h1>
        <p className="mt-1.5 text-sm text-rose-700">
          {extractApiError(roomErrObj, 'You need to join or be invited to view this group.')}
        </p>
        <Link to="/chat" className="btn-primary mt-5">Back to Travel Groups</Link>
      </div>
    );
  }

  if (!roomData) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <p className="ml-2 text-slate-500">Loading chat…</p>
      </div>
    );
  }

  const isGroupAdmin = Boolean(roomData.isGroupAdmin || roomData.createdBy === user?._id);
  const canInvite = !roomData.isPrivate || isGroupAdmin;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <ChatHeader
        roomData={roomData}
        isGroupAdmin={isGroupAdmin}
        canInvite={canInvite}
        panel={panel}
        onTogglePanel={togglePanel}
        onDeleteGroup={() => deleteMutation.mutate(roomId)}
        onLeaveGroup={() => leaveMutation.mutate(roomId)}
        deletePending={deleteMutation.isPending}
        leavePending={leaveMutation.isPending}
      />

      {chatErr && (
        <p role="alert" className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {chatErr}
        </p>
      )}

      {panel === 'invite' && canInvite && (
        <InvitePanel roomId={roomId} onClose={() => setPanel('')} />
      )}

      {panel === 'members' && (
        <MembersPanel
          roomData={roomData}
          currentUserId={user?._id}
          isGroupAdmin={isGroupAdmin}
          onRemoveMember={(memberId) => removeMemberMutation.mutate(memberId)}
          isRemoving={removeMemberMutation.isPending}
          onClose={() => setPanel('')}
        />
      )}

      {panel === 'share' && (
        <SharePlanPanel
          itineraries={myItineraries}
          sharing={sharing}
          error={shareErr}
          onShare={sharePlan}
          onClose={() => { setShareErr(''); setPanel(''); }}
        />
      )}

      <ChatMessageList
        messages={messages}
        currentUserId={user?._id}
        historyLoading={historyLoading}
        bottomRef={bottomRef}
      />

      <ChatInput
        value={input}
        sending={sendMutation.isPending}
        onChange={(e) => setInput(e.target.value)}
        onSend={sendMessage}
      />
    </div>
  );
}
