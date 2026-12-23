import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, ChevronLeft, Loader2, Users, UserPlus, Lock, Globe, Share2, LogOut, Trash2 } from 'lucide-react';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import InvitePanel from '../components/chat/InvitePanel.jsx';
import MembersPanel from '../components/chat/MembersPanel.jsx';
import SharePlanPanel from '../components/chat/SharePlanPanel.jsx';

export default function ChatRoom() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState([]);
  const [joined, setJoined] = useState(false);
  const [socketErr, setSocketErr] = useState('');
  const [shareErr, setShareErr] = useState('');
  const [sharing, setSharing] = useState(false);
  const [panel, setPanel] = useState(''); // '', 'invite', 'members', 'share'
  const typingTimerRef = useRef({});
  const bottomRef = useRef(null);

  const togglePanel = (name) => {
    setShareErr('');
    setPanel((cur) => (cur === name ? '' : name));
  };

  const { data: roomData, isError: roomError, error: roomErrObj } = useQuery({
    queryKey: ['chatroom', roomId],
    queryFn: () => api.get(`/chatrooms/${roomId}`).then((r) => r.data.data),
    retry: false,
  });

  const { data: myItineraries } = useQuery({
    queryKey: ['itineraries', 'mine'],
    queryFn: () => api.get('/itineraries/mine').then((r) => r.data.data),
    enabled: panel === 'share',
  });

  const { data: historyData, isPending: historyLoading } = useQuery({
    queryKey: ['messages', roomId],
    queryFn: () => api.get(`/chatrooms/${roomId}/messages`).then((r) => r.data),
    enabled: Boolean(roomData),
  });

  const leaveMutation = useMutation({
    mutationFn: () => api.post(`/chatrooms/${roomId}/leave`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chatrooms'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      navigate('/chat');
    },
    onError: (e) => setSocketErr(e.response?.data?.message || 'Could not leave group.'),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/chatrooms/${roomId}`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chatrooms'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      navigate('/chat');
    },
    onError: (e) => setSocketErr(e.response?.data?.message || 'Could not delete group.'),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId) => api.delete(`/chatrooms/${roomId}/members/${memberId}`).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chatroom', roomId] });
      qc.invalidateQueries({ queryKey: ['chatrooms'] });
    },
    onError: (e) => setSocketErr(e.response?.data?.message || 'Could not remove member.'),
  });

  useEffect(() => {
    if (historyData?.data) setMessages(historyData.data.slice().reverse());
  }, [historyData]);

  useEffect(() => {
    if (!socket || !roomData) return;

    socket.emit('join_room', roomId, (ack) => {
      if (ack?.error) {
        setSocketErr(ack.error);
        return;
      }
      setSocketErr('');
      setJoined(true);
    });

    const onNewMessage = (msg) => {
      setMessages((prev) => (prev.some((m) => m._id && m._id === msg._id) ? prev : [...prev, msg]));
      setTyping((prev) => prev.filter((id) => id !== msg.senderId?._id));
    };

    const onTyping = ({ userId, isTyping }) => {
      if (userId === user?._id) return;
      setTyping((prev) =>
        isTyping
          ? prev.includes(userId) ? prev : [...prev, userId]
          : prev.filter((id) => id !== userId)
      );
    };

    const onRoomDeleted = () => {
      qc.invalidateQueries({ queryKey: ['chatrooms'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      navigate('/chat');
    };

    socket.on('new_message', onNewMessage);
    socket.on('typing', onTyping);
    socket.on('room_deleted', onRoomDeleted);
    return () => {
      socket.off('new_message', onNewMessage);
      socket.off('typing', onTyping);
      socket.off('room_deleted', onRoomDeleted);
    };
  }, [socket, roomId, roomData, user?._id, qc, navigate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendTyping = useCallback((isTyping) => {
    socket?.emit('typing', { roomId, isTyping });
  }, [socket, roomId]);

  const handleInput = (e) => {
    setInput(e.target.value);
    sendTyping(true);
    clearTimeout(typingTimerRef.current.id);
    typingTimerRef.current.id = setTimeout(() => sendTyping(false), 2000);
  };

  const sendMessage = () => {
    const text = input.trim();
    if (!text || !socket) return;
    socket.emit('send_message', { roomId, text }, (ack) => {
      if (ack?.error) setSocketErr(ack.error);
    });
    setInput('');
    sendTyping(false);
    clearTimeout(typingTimerRef.current.id);
  };

  const sharePlan = async (itin) => {
    if (sharing) return;
    setShareErr('');
    setSharing(true);
    try {
      const { data } = await api.post(`/chatrooms/${roomId}/share-itinerary`, {
        itineraryId: itin._id,
      });
      if (data?.data) {
        setMessages((prev) =>
          prev.some((m) => m._id && m._id === data.data._id) ? prev : [...prev, data.data]
        );
      }
      setPanel('');
    } catch (err) {
      setShareErr(err.response?.data?.message || 'Could not share travel plan.');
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
          {roomErrObj?.response?.data?.message || 'You need to join or be invited to view this group.'}
        </p>
        <Link to="/chat" className="btn-primary mt-5">Back to Travel Groups</Link>
      </div>
    );
  }

  if (!socket || !roomData) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
        <p className="ml-2 text-slate-500">Connecting to chat…</p>
      </div>
    );
  }

  const isGroupAdmin = Boolean(roomData.isGroupAdmin || roomData.createdBy === user?._id);
  const canInvite = !roomData.isPrivate || isGroupAdmin;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <div className="mb-3 flex items-center gap-2 flex-wrap">
        <Link to="/chat" aria-label="Back to Travel Groups" className="rounded-xl p-1.5 text-brand-600 hover:bg-brand-50 transition-colors">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="truncate font-bold text-slate-900">{roomData.name}</h1>
            <span className={roomData.isPrivate ? 'badge-warning' : 'badge-success'}>
              {roomData.isPrivate
                ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</>
                : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
            </span>
            {isGroupAdmin && <span className="badge-brand">Admin</span>}
          </div>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Users className="h-3 w-3" aria-hidden="true" />
            {roomData.totalMemberCount ?? roomData.members?.length ?? 0} members
          </p>
        </div>

        <button
          onClick={() => togglePanel('members')}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
            panel === 'members'
              ? 'border-brand-300 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
          }`}
        >
          <Users className="h-3.5 w-3.5" aria-hidden="true" /> Members
        </button>

        <button
          onClick={() => togglePanel('share')}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
            panel === 'share'
              ? 'border-brand-300 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
          }`}
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share Plan
        </button>

        {canInvite && (
          <button
            onClick={() => togglePanel('invite')}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
              panel === 'invite'
                ? 'border-brand-300 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Invite
          </button>
        )}

        {isGroupAdmin ? (
          <button
            onClick={() => confirm(`Delete group "${roomData.name}" and all its messages? This cannot be undone.`) && deleteMutation.mutate()}
            disabled={deleteMutation.isPending}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-all"
          >
            {deleteMutation.isPending
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            Delete Group
          </button>
        ) : (
          <button
            onClick={() => confirm(`Leave "${roomData.name}"?`) && leaveMutation.mutate()}
            disabled={leaveMutation.isPending}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition-all"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Leave
          </button>
        )}
      </div>

      {socketErr && (
        <p role="alert" className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {socketErr}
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

      {/* Messages */}
      <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
        {historyLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
              <Send className="h-5 w-5 text-brand-400" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-slate-600">No messages yet</p>
            <p className="text-xs text-slate-400 mt-1">Say hello to start the conversation!</p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isMe = msg.senderId?._id === user?._id || msg.senderId === user?._id;
            return (
              <div key={msg._id ?? i} className={`flex ${isMe ? 'justify-end' : 'justify-start'} gap-2`}>
                {!isMe && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                    {(msg.senderId?.name ?? '?')[0].toUpperCase()}
                  </div>
                )}
                <div className={`max-w-[70%] flex flex-col gap-0.5 ${isMe ? 'items-end' : 'items-start'}`}>
                  {!isMe && <span className="ml-1 text-xs text-slate-500">{msg.senderId?.name}</span>}
                  <div className={`rounded-2xl px-3.5 py-2 text-sm ${
                    isMe
                      ? 'rounded-tr-sm bg-brand-600 text-white'
                      : 'rounded-tl-sm bg-slate-100 text-slate-800'
                  }`}>
                    {msg.sharedItinerary?.itineraryId ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs opacity-90">
                          <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Shared travel plan
                        </div>
                        <p className="font-semibold">{msg.sharedItinerary.title}</p>
                        <Link
                          to={`/itineraries/${msg.sharedItinerary.itineraryId}`}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                            isMe
                              ? 'bg-white/20 text-white hover:bg-white/30'
                              : 'bg-white text-brand-700 ring-1 ring-slate-200 hover:bg-brand-50'
                          }`}
                        >
                          Open Itinerary →
                        </Link>
                      </div>
                    ) : (
                      msg.text
                    )}
                  </div>
                  <span className="mx-1 text-xs text-slate-400">
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
              </div>
            );
          })
        )}

        {typing.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100" />
            <div className="rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2.5">
              <div className="flex items-center gap-1">
                {[0, 1, 2].map((n) => (
                  <span key={n} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${n * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="mt-3 flex items-center gap-2">
        <input
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition-colors"
          placeholder={joined ? 'Type a message…' : 'Connecting…'}
          value={input}
          onChange={handleInput}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
          disabled={!joined}
        />
        <button
          onClick={sendMessage}
          disabled={!joined || !input.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 transition-colors"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
