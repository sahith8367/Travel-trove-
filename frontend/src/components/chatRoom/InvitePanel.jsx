import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { X, Loader2 } from 'lucide-react';
import { userService } from '../../services/userService.js';
import { chatService } from '../../services/chatService.js';
import { extractApiError } from '../../utils/format.js';

export default function InvitePanel({ roomId, onClose }) {
  const qc = useQueryClient();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [toast, setToast] = useState(null);
  const debounceRef = useRef(null);

  const runSearch = useCallback(async (q) => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const users = await userService.search(q);
      setResults(users);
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
    setTimeout(() => setToast(null), 4000);
  };

  const sendInvite = async (userId) => {
    try {
      const data = await chatService.inviteUser(roomId, userId);
      showToast(true, data.message);
      setResults((prev) => prev.filter((u) => u._id !== userId));
      qc.invalidateQueries({ queryKey: ['chatroom', roomId] });
    } catch (e) {
      showToast(false, extractApiError(e, 'Invite failed.'));
    }
  };

  return (
    <div className="mb-3 card p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Invite to Group</span>
        <button
          onClick={onClose}
          aria-label="Close invite panel"
          className="rounded-lg p-1 hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {toast && (
        <p
          role="status"
          className={`mb-3 rounded-xl px-3 py-2 text-xs font-medium ${
            toast.ok
              ? 'bg-brand-50 text-brand-700 border border-brand-100'
              : 'bg-rose-50 text-rose-700 border border-rose-100'
          }`}
        >
          {toast.msg}
        </p>
      )}

      <input
        autoFocus
        className="input"
        placeholder="Search users by name or email…"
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
            <li key={u._id} className="flex items-center justify-between gap-2 py-2 flex-wrap">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{u.name}</p>
                <p className="text-xs text-slate-400 truncate">{u.email}</p>
              </div>
              <button onClick={() => sendInvite(u._id)} className="btn-primary btn-sm shrink-0">
                Send Invite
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
