import { Link } from 'react-router-dom';
import { ChevronLeft, Loader2, Users, UserPlus, Lock, Globe, Share2, LogOut, Trash2 } from 'lucide-react';

export default function ChatHeader({
  roomData,
  isGroupAdmin,
  canInvite,
  panel,
  onTogglePanel,
  onDeleteGroup,
  onLeaveGroup,
  deletePending,
  leavePending,
}) {
  const panelBtnCls = (name) =>
    `flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${panel === name
      ? 'border-brand-300 bg-brand-50 text-brand-700'
      : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
    }`;

  return (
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

      <button onClick={() => onTogglePanel('members')} className={panelBtnCls('members')}>
        <Users className="h-3.5 w-3.5" aria-hidden="true" /> Members
      </button>

      <button onClick={() => onTogglePanel('share')} className={panelBtnCls('share')}>
        <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share Plan
      </button>

      {canInvite && (
        <button onClick={() => onTogglePanel('invite')} className={panelBtnCls('invite')}>
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" /> Invite
        </button>
      )}

      {isGroupAdmin ? (
        <button
          onClick={() => confirm(`Delete group "${roomData.name}" and all its messages? This cannot be undone.`) && onDeleteGroup()}
          disabled={deletePending}
          className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-all"
        >
          {deletePending
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            : <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
          Delete Group
        </button>
      ) : (
        <button
          onClick={() => confirm(`Leave "${roomData.name}"?`) && onLeaveGroup()}
          disabled={leavePending}
          className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition-all"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Leave
        </button>
      )}
    </div>
  );
}
