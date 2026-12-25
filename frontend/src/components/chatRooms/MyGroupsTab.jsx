import { Link } from 'react-router-dom';
import { MessageSquare, Users, Calendar, Loader2, Lock, Globe, LogOut, Trash2 } from 'lucide-react';
import { formatDateRange } from '../../utils/date.js';

export default function MyGroupsTab({
  rooms,
  isPending,
  onLeave,
  onDelete,
  leavePending,
  deletingRoomId,
}) {
  if (isPending) {
    return (
      <div className="flex h-32 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!rooms?.length) {
    return (
      <div className="empty-state">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
          <MessageSquare className="h-7 w-7 text-brand-400" aria-hidden="true" />
        </div>
        <p className="font-semibold text-slate-700">No groups yet</p>
        <p className="mt-1 text-sm text-slate-500">Join a public group, accept an invitation, or create your own.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rooms.map((room) => (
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
                    {formatDateRange(room.dateRangeStart, room.dateRangeEnd)}
                  </span>
                )}
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <Link to={`/chat/${room._id}`} className="badge-brand px-3 py-1.5">Open →</Link>
            {room.isGroupAdmin ? (
              <button
                onClick={() => confirm(`Delete group "${room.name}" and all its messages? This cannot be undone.`) && onDelete(room._id)}
                disabled={deletingRoomId === room._id}
                className="btn-secondary btn-sm border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete Group
              </button>
            ) : (
              <button
                onClick={() => confirm(`Leave "${room.name}"?`) && onLeave(room._id)}
                disabled={leavePending}
                className="btn-secondary btn-sm border-rose-200 text-rose-600 hover:bg-rose-50 gap-1"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Leave
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
