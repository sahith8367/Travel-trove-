import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { Send, ChevronLeft, Loader2, Users, UserPlus, X, Lock, Globe, Share2 } from 'lucide-react';

// ── InvitePanel ───────────────────────────────────────────────────────────────
function InvitePanel({ roomId, onClose }) {
  const qc                          = useQueryClient();
  const [query, setQuery]           = useState('');
  const [results, setResults]       = useState([]);
  const [searching, setSearching]   = useState(false);
  const [toast, setToast]           = useState(null);
  const debounceRef                 = useRef(null);

  const runSearch = useCallback(async (q) => {
    if (q.trim().length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const { data } = await api.get('/users/search', { params: { query: q } });
      setResults(data.data);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleChange = (e) => {
    const q = e.target.value;
    setQuery(q);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(q), 300);
  };

  const showToast = (ok, msg) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const invite = async (userId) => {
    try {
      const { data } = await api.post(`/chatrooms/${roomId}/invite`, { userId });
      showToast(true, data.message);
      setResults((prev) => prev.filter((u) => u._id !== userId));
      qc.invalidateQueries({ queryKey: ['chatroom', roomId] });
    } catch (e) {
      showToast(false, e.response?.data?.message || 'Invite failed.');
    }
  };

  return (
    <div className="mb-3 card p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Invite to Room</span>
        <button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600">
          <X className="h-4 w-4" />
        </button>
      </div>

      {toast && (
        <p className={`mb-3 rounded-xl px-3 py-2 text-xs font-medium ${toast.ok ? 'bg-brand-50 text-brand-700 border border-brand-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
          {toast.msg}
        </p>
      )}

      <input
        autoFocus
        className="input"
        placeholder="Search by name or email…"
        value={query}
        onChange={handleChange}
      />

      {searching && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
          <Loader2 className="h-3 w-3 animate-spin" /> Searching…
        </p>
      )}

      {!searching && results.length > 0 && (
        <ul className="mt-2 divide-y divide-slate-100">
          {results.map((u) => (
            <li key={u._id}>
              <button
                onClick={() => invite(u._id)}
                className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-sm hover:bg-brand-50 transition-colors"
              >
                <span className="font-medium text-slate-800">{u.name}</span>
                <span className="text-xs text-slate-400">{u.email}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!searching && query.trim().length >= 2 && results.length === 0 && (
        <p className="mt-2 text-xs text-slate-400">No users found.</p>
      )}
    </div>
  );
}

// ── ChatRoom ──────────────────────────────────────────────────────────────────
export default function ChatRoom() {
  const { roomId }  = useParams();
  const { user }    = useAuth();
  const socket      = useSocket();
  const [messages, setMessages]     = useState([]);
  const [input, setInput]           = useState('');
  const [typing, setTyping]         = useState([]);
  const [joined, setJoined]         = useState(false);
  const [socketErr, setSocketErr]   = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [showSharePlan, setShowSharePlan] = useState(false);
  const typingTimerRef              = useRef({});
  const bottomRef                   = useRef(null);

  const { data: myItineraries } = useQuery({
    queryKey: ['itineraries', 'mine'],
    queryFn:  () => api.get('/itineraries/mine').then((r) => r.data.data),
    enabled:  showSharePlan,
  });

  const sharePlan = (itin) => {
    if (!socket || !joined) return;
    const text = `📋 Shared travel plan: ${itin.title} — ${window.location.origin}/itineraries/${itin._id}`;
    socket.emit('send_message', { roomId, text }, (ack) => {
      if (ack?.error) setSocketErr(ack.error);
    });
    setShowSharePlan(false);
  };

  const { data: roomData } = useQuery({
    queryKey: ['chatroom', roomId],
    queryFn:  () => api.get(`/chatrooms/${roomId}`).then((r) => r.data.data),
  });

  const { data: historyData, isPending: historyLoading } = useQuery({
    queryKey: ['messages', roomId],
    queryFn:  () => api.get(`/chatrooms/${roomId}/messages`).then((r) => r.data),
  });

  useEffect(() => {
    if (historyData?.data) setMessages(historyData.data.slice().reverse());
  }, [historyData]);

  useEffect(() => {
    if (!socket) return;

    socket.emit('join_room', roomId, (ack) => {
      if (ack?.error) { setSocketErr(ack.error); return; }
      setJoined(true);
    });

    const onNewMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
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

    socket.on('new_message', onNewMessage);
    socket.on('typing',      onTyping);
    return () => {
      socket.off('new_message', onNewMessage);
      socket.off('typing',      onTyping);
    };
  }, [socket, roomId, user?._id]);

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

  if (!socket) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-slate-500">Connecting to chat…</p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      {/* Header */}
      <div className="mb-3 flex items-center gap-3">
        <Link to="/chat" className="rounded-xl p-1.5 text-brand-600 hover:bg-brand-50 transition-colors">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="truncate font-bold text-slate-900">{roomData?.name ?? 'Chat Room'}</h1>
            {roomData && (
              <span className={roomData.isPrivate ? 'badge-warning' : 'badge-success'}>
                {roomData.isPrivate ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</> : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
              </span>
            )}
          </div>
          {roomData?.members?.length > 0 && (
            <p className="flex items-center gap-1 text-xs text-slate-500">
              <Users className="h-3 w-3" aria-hidden="true" />
              {roomData.totalMemberCount ?? roomData.members.length} members
            </p>
          )}
        </div>
        <button
          onClick={() => { setShowSharePlan((v) => !v); setShowInvite(false); }}
          title="Share travel plan"
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
            showSharePlan
              ? 'border-brand-300 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
          }`}
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          Share Plan
        </button>
        <button
          onClick={() => setShowInvite((v) => !v)}
          title="Invite someone"
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
            showInvite
              ? 'border-brand-300 bg-brand-50 text-brand-700'
              : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          Invite
        </button>
        {!joined && !socketErr && (
          <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
        )}
        {socketErr && (
          <p className="text-xs text-rose-600">{socketErr}</p>
        )}
      </div>

      {/* Invite panel */}
      {showInvite && (
        <InvitePanel roomId={roomId} onClose={() => setShowInvite(false)} />
      )}

      {/* Share Travel Plan panel */}
      {showSharePlan && (
        <div className="mb-3 card p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">Share a Travel Plan</span>
            <button onClick={() => setShowSharePlan(false)} aria-label="Close share panel" className="rounded-lg p-1 hover:bg-slate-100 text-slate-400">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {!myItineraries?.length ? (
            <p className="text-xs text-slate-500">You have no saved itineraries yet. <Link to="/itineraries/new" className="text-brand-600 underline">Create one</Link>.</p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
              {myItineraries.map((it) => (
                <li key={it._id}>
                  <button
                    onClick={() => sharePlan(it)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-brand-50"
                  >
                    <span className="font-medium text-slate-800 truncate">{it.title}</span>
                    <span className="text-xs font-semibold text-brand-600 shrink-0 ml-2">Send</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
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
              <Send className="h-5 w-5 text-brand-400" />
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
                  {!isMe && (
                    <span className="ml-1 text-xs text-slate-500">{msg.senderId?.name}</span>
                  )}
                  <div className={`rounded-2xl px-3.5 py-2 text-sm ${
                    isMe
                      ? 'rounded-tr-sm bg-brand-600 text-white'
                      : 'rounded-tl-sm bg-slate-100 text-slate-800'
                  }`}>
                    {msg.text}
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
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50 transition-colors"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
