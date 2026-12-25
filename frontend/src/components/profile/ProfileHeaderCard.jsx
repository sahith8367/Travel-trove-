import { Calendar, ShieldCheck, Camera } from 'lucide-react';
import { formatMemberSince } from '../../utils/date.js';
import Avatar from '../common/Avatar.jsx';

export default function ProfileHeaderCard({ user, onEditAvatar }) {
  const memberSince = formatMemberSince(user.createdAt);

  return (
    <div className="card p-6">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative shrink-0">
          <Avatar src={user.avatarUrl} name={user.name} size="lg" className="shadow-sm" />
          {onEditAvatar && (
            <button
              type="button"
              onClick={onEditAvatar}
              aria-label="Change avatar"
              title="Change avatar"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-white shadow hover:bg-brand-700 transition-colors"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-lg font-bold text-slate-900 truncate">{user.name}</p>
            <span className="badge-brand capitalize">
              {user.role === 'admin' && <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
              {user.role === 'admin' ? 'Administrator' : 'Traveler'}
            </span>
          </div>
          {user.email && <p className="mt-0.5 text-sm text-slate-500 truncate">{user.email}</p>}
          {memberSince && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Member since {memberSince}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
