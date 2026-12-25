import { Loader2, Lock, Globe, Mail, Check } from 'lucide-react';

export default function InvitationsTab({
  invitations,
  isPending,
  onAccept,
  onDecline,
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

  if (!invitations?.length) {
    return (
      <div className="empty-state">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
          <Mail className="h-7 w-7 text-brand-400" aria-hidden="true" />
        </div>
        <p className="font-semibold text-slate-700">No pending invitations</p>
        <p className="mt-1 text-sm text-slate-500">
          When a group admin invites you to a group, it will appear here to accept or decline.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {invitations.map((room) => (
        <div key={room._id} className="card p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-slate-900">{room.name}</p>
              <span className={room.isPrivate ? 'badge-warning' : 'badge-success'}>
                {room.isPrivate
                  ? <><Lock className="h-3 w-3" aria-hidden="true" /> Private</>
                  : <><Globe className="h-3 w-3" aria-hidden="true" /> Public</>}
              </span>
              {room.destinationId?.name && <span className="badge-muted">{room.destinationId.name}</span>}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Invited by {room.createdBy?.name ?? 'Group Admin'} · {room.totalMemberCount} member{room.totalMemberCount !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onAccept(room._id)}
              disabled={acceptPending}
              className="btn-primary btn-sm gap-1"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Accept
            </button>
            <button
              onClick={() => onDecline(room._id)}
              disabled={declinePending}
              className="btn-secondary btn-sm"
            >
              Decline
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
