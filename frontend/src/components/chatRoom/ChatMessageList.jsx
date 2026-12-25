import { Link } from 'react-router-dom';
import { Send, Loader2, Globe, MapPin, Calendar, Map } from 'lucide-react';
import { formatDateRange, formatTime } from '../../utils/date.js';
import { formatCurrency } from '../../utils/format.js';
import Avatar from '../common/Avatar.jsx';

function SharedPlanCard({ plan }) {
  const itinId = typeof plan.itineraryId === 'object' ? plan.itineraryId?._id : plan.itineraryId;

  return (
    <div className="w-64 sm:w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm">
      <Link to={`/itineraries/${itinId}`} className="block relative h-32 w-full overflow-hidden bg-gradient-to-br from-brand-100 to-brand-200">
        {plan.image ? (
          <img
            src={plan.image}
            alt={plan.title}
            className="h-full w-full object-cover"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Map className="h-8 w-8 text-brand-400" aria-hidden="true" />
          </div>
        )}
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          <Globe className="h-3 w-3" aria-hidden="true" /> Shared travel plan
        </span>
      </Link>

      <div className="p-3 space-y-2">
        <div>
          <p className="font-semibold text-sm text-slate-900 line-clamp-1">{plan.title}</p>
          {plan.destinationName && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{plan.destinationName}</span>
            </p>
          )}
        </div>

        {(plan.startDate || plan.daysCount != null || plan.totalCost > 0) && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
            {plan.startDate && (
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                {formatDateRange(plan.startDate, plan.endDate)}
              </span>
            )}
            {plan.daysCount != null && (
              <span>{plan.daysCount} day{plan.daysCount !== 1 ? 's' : ''}</span>
            )}
            {plan.activitiesCount > 0 && (
              <span>{plan.activitiesCount} activit{plan.activitiesCount !== 1 ? 'ies' : 'y'}</span>
            )}
            {plan.totalCost > 0 && (
              <span className="font-semibold text-accent-600">{formatCurrency(plan.totalCost)}</span>
            )}
          </div>
        )}

        <Link
          to={`/itineraries/${itinId}`}
          className="btn-primary btn-sm w-full"
        >
          Open Itinerary →
        </Link>
      </div>
    </div>
  );
}

export default function ChatMessageList({ messages, currentUserId, historyLoading, bottomRef }) {
  return (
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
          const isMe = msg.senderId?._id === currentUserId || msg.senderId === currentUserId;
          return (
            <div key={msg._id ?? i} className={`flex ${isMe ? 'justify-end' : 'justify-start'} gap-2`}>
              {!isMe && (
                <Avatar src={msg.senderId?.avatarUrl} name={msg.senderId?.name} size="sm" />
              )}
              <div className={`max-w-[75%] flex flex-col gap-0.5 ${isMe ? 'items-end' : 'items-start'}`}>
                {!isMe && <span className="ml-1 text-xs text-slate-500">{msg.senderId?.name}</span>}
                {msg.sharedItinerary?.itineraryId ? (
                  <SharedPlanCard plan={msg.sharedItinerary} />
                ) : (
                  <div className={`rounded-2xl px-3.5 py-2 text-sm ${isMe
                    ? 'rounded-tr-sm bg-brand-600 text-white'
                    : 'rounded-tl-sm bg-slate-100 text-slate-800'
                    }`}>
                    {msg.text}
                  </div>
                )}
                <span className="mx-1 text-xs text-slate-400">
                  {formatTime(msg.createdAt)}
                </span>
              </div>
            </div>
          );
        })
      )}

      <div ref={bottomRef} />
    </div>
  );
}