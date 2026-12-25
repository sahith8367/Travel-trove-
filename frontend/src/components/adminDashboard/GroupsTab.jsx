import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit2, Trash2, Loader2, Lock, Globe, Users, MessageCircle, UserMinus } from 'lucide-react';
import { useAdminGroups, useAdminGroupMessages } from '../../hooks/useAdmin.js';
import { adminService } from '../../services/adminService.js';
import { extractApiError } from '../../utils/format.js';
import { formatDateRange, formatShortDate, formatTime, toDateInput } from '../../utils/date.js';

export default function GroupsTab({ destinations, onSuccess, onError }) {
  const qc = useQueryClient();
  const { data: groups = [], isPending } = useAdminGroups();
  const [editingId, setEditingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', destinationId: '', isPrivate: false, dateRangeStart: '', dateRangeEnd: '' });

  const { data: messages = [], isPending: messagesLoading } = useAdminGroupMessages(expandedId);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'groups'] });
    qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    qc.invalidateQueries({ queryKey: ['chatrooms'] });
  };

  const updateGroupMutation = useMutation({
    mutationFn: () => adminService.updateGroup(editingId, {
      ...form,
      isPrivate: Boolean(form.isPrivate),
      dateRangeStart: form.dateRangeStart || undefined,
      dateRangeEnd: form.dateRangeEnd || undefined,
    }),
    onSuccess: (res) => {
      refresh();
      setEditingId(null);
      onSuccess(res.message || 'Group updated.');
    },
    onError: (e) => onError(extractApiError(e, 'Could not update group.')),
  });

  const deleteGroupMutation = useMutation({
    mutationFn: (id) => adminService.deleteGroup(id),
    onSuccess: (res, id) => {
      if (expandedId === id) setExpandedId(null);
      if (editingId === id) setEditingId(null);
      refresh();
      onSuccess(res.message || 'Group deleted.');
    },
    onError: (e) => onError(extractApiError(e, 'Could not delete group.')),
  });

  const removeMemberMutation = useMutation({
    mutationFn: ({ groupId, userId }) => adminService.removeGroupMember(groupId, userId),
    onSuccess: (res) => {
      refresh();
      onSuccess(res.message || 'Member removed.');
    },
    onError: (e) => onError(extractApiError(e, 'Could not remove member.')),
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (messageId) => adminService.deleteMessage(messageId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['admin', 'group-messages', expandedId] });
      refresh();
      onSuccess(res.message || 'Message deleted.');
    },
    onError: (e) => onError(extractApiError(e, 'Could not delete message.')),
  });

  const startEdit = (g) => {
    setEditingId(g._id);
    setForm({
      name: g.name || '',
      description: g.description || '',
      destinationId: g.destinationId?._id || '',
      isPrivate: Boolean(g.isPrivate),
      dateRangeStart: toDateInput(g.dateRangeStart),
      dateRangeEnd: toDateInput(g.dateRangeEnd),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {editingId && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateGroupMutation.mutate();
          }}
          className="card p-5 space-y-4 border-brand-200 bg-brand-50/30"
        >
          <h2 className="font-semibold text-slate-800">Edit Travel Group</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" required placeholder="Group name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <select aria-label="Destination" className="input" value={form.destinationId} onChange={(e) => setForm({ ...form, destinationId: e.target.value })}>
              <option value="">No destination</option>
              {(destinations ?? []).map((d) => (
                <option key={d._id} value={d._id}>{d.name}, {d.country}</option>
              ))}
            </select>
            <input type="date" aria-label="Start date" className="input" value={form.dateRangeStart} onChange={(e) => setForm({ ...form, dateRangeStart: e.target.value })} />
            <input type="date" aria-label="End date" className="input" value={form.dateRangeEnd} onChange={(e) => setForm({ ...form, dateRangeEnd: e.target.value })} />
          </div>
          <textarea rows={2} className="input resize-none" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600" checked={form.isPrivate} onChange={(e) => setForm({ ...form, isPrivate: e.target.checked })} />
            Private group (invite-only)
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={updateGroupMutation.isPending} className="btn-primary btn-sm">Save Group</button>
            <button type="button" onClick={() => setEditingId(null)} className="btn-secondary btn-sm">Cancel</button>
          </div>
        </form>
      )}

      {isPending ? (
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      ) : groups.length === 0 ? (
        <div className="empty-state py-10">
          <p className="font-semibold text-slate-700">No travel groups found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => {
            const isExpanded = expandedId === g._id;
            return (
              <div key={g._id} className="card p-4 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-slate-900">{g.name}</p>
                      <span className={g.isPrivate ? 'badge-warning' : 'badge-success'}>
                        {g.isPrivate
                          ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</>
                          : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
                      </span>
                      {g.destinationId?.name && <span className="badge-muted">{g.destinationId.name}</span>}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
                      <span>by {g.createdBy?.name ?? 'Unknown'}</span>
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" aria-hidden="true" /> {g.members?.length ?? 0} members</span>
                      <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" aria-hidden="true" /> {g.messageCount ?? 0} messages</span>
                      {g.dateRangeStart && <span>{formatDateRange(g.dateRangeStart, g.dateRangeEnd)}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : g._id)}
                      className="btn-secondary btn-sm gap-1"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {isExpanded ? 'Hide Details' : 'Members & Messages'}
                    </button>
                    <button type="button" onClick={() => startEdit(g)} className="btn-secondary btn-sm gap-1">
                      <Edit2 className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => confirm(`Delete group "${g.name}" and all its messages?`) && deleteGroupMutation.mutate(g._id)}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete ${g.name}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-100 pt-3 grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                        Members ({g.members?.length ?? 0})
                      </p>
                      {(g.members ?? []).length === 0 ? (
                        <p className="text-xs text-slate-400">No members.</p>
                      ) : (
                        <ul className="space-y-1.5 max-h-52 overflow-y-auto">
                          {g.members.map((m) => (
                            <li key={m._id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs">
                              <span className="truncate font-medium text-slate-800">{m.name} ({m.email || 'no email'})</span>
                              <button
                                type="button"
                                onClick={() => confirm(`Remove ${m.name} from "${g.name}"?`) && removeMemberMutation.mutate({ groupId: g._id, userId: m._id })}
                                className="inline-flex items-center gap-1 text-rose-600 hover:underline shrink-0"
                              >
                                <UserMinus className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                        Recent Messages ({messages.length})
                      </p>
                      {messagesLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
                      ) : messages.length === 0 ? (
                        <p className="text-xs text-slate-400">No messages in this group.</p>
                      ) : (
                        <ul className="space-y-1.5 max-h-52 overflow-y-auto">
                          {messages.map((msg) => (
                            <li key={msg._id} className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-700">
                                  {msg.senderId?.name ?? 'Deleted user'}{' '}
                                  <span className="font-normal text-slate-400">
                                    {formatShortDate(msg.createdAt)} {formatTime(msg.createdAt)}
                                  </span>
                                </p>
                                <p className="text-slate-600 break-words">{msg.text}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => confirm('Delete this message?') && deleteMessageMutation.mutate(msg._id)}
                                className="text-rose-500 hover:text-rose-700 shrink-0"
                                aria-label="Delete message"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
