import { X, UserMinus } from 'lucide-react';

export default function MembersPanel({
  roomData,
  currentUserId,
  isGroupAdmin,
  onRemoveMember,
  isRemoving,
  onClose,
}) {
  const members = roomData.members ?? [];
  const pendingInvites = roomData.pendingInvites ?? [];

  return (
    <div className="mb-3 card p-4 max-h-60 overflow-y-auto space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">
          Members ({members.length})
        </span>
        <button
          onClick={onClose}
          aria-label="Close members panel"
          className="rounded-lg p-1 hover:bg-slate-100 text-slate-400"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <ul className="divide-y divide-slate-100">
        {members.map((m) => {
          const isCreator = roomData.createdBy === m._id;
          const isSelf = m._id === currentUserId;
          return (
            <li key={m._id} className="flex items-center justify-between gap-2 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                  {(m.name ?? '?')[0].toUpperCase()}
                </div>
                <span className="text-sm font-medium text-slate-800 truncate">
                  {m.name}{isSelf ? ' (You)' : ''}
                </span>
                {isCreator && <span className="badge-brand">Admin</span>}
              </div>

              {isGroupAdmin && !isSelf && (
                <button
                  onClick={() => confirm(`Remove ${m.name} from the group?`) && onRemoveMember(m._id)}
                  disabled={isRemoving}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <UserMinus className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {isGroupAdmin && pendingInvites.length > 0 && (
        <div className="border-t border-slate-100 pt-2">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Pending Invitations ({pendingInvites.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {pendingInvites.map((inv) => (
              <span key={inv._id} className="badge-warning">
                {inv.name || inv.email || 'Invited user'}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
