import { Link } from 'react-router-dom';
import { Users, Calendar, Loader2, Lock, Globe, Check } from 'lucide-react';
import { formatDateRange } from '../../utils/date.js';

export default function AllGroupsTab({
  rooms,
  isPending,
  onJoin,
  onAccept,
  onDecline,
  joinPending,
  acceptPending,
  declinePending,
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
        <p className="font-semibold text-slate-700">No travel groups available</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rooms.map((room) => (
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
                  {formatDateRange(room.dateRangeStart, room.dateRangeEnd)}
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
                  onClick={() => onAccept(room._id)}
                  disabled={acceptPending}
                  className="btn-primary btn-sm gap-1"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Accept Invite
                </button>
                <button
                  onClick={() => onDecline(room._id)}
                  disabled={declinePending}
                  className="btn-secondary btn-sm"
                >
                  Decline
                </button>
              </>
            ) : (
              <button
                onClick={() => onJoin(room)}
                disabled={joinPending}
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
  );
}
