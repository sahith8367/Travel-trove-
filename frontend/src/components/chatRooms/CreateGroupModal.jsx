import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { X, Lock, Globe, Loader2 } from 'lucide-react';
import { chatService } from '../../services/chatService.js';
import { todayISO } from '../../utils/date.js';
import { extractApiError } from '../../utils/format.js';

export default function CreateGroupModal({ destinations, onClose }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [err, setErr] = useState('');
  const { register, handleSubmit, watch, formState: { isSubmitting } } = useForm({
    defaultValues: { isPrivate: false },
  });

  const onSubmit = async ({ destinationId, name, description, isPrivate, dateRangeStart, dateRangeEnd }) => {
    setErr('');
    if (dateRangeStart && dateRangeStart < todayISO()) {
      setErr('Trip start date cannot be before today.');
      return;
    }
    if (dateRangeStart && dateRangeEnd && dateRangeEnd < dateRangeStart) {
      setErr('Trip end date cannot be before the start date.');
      return;
    }

    try {
      const data = await chatService.createRoom({
        destinationId,
        name,
        description,
        isPrivate: Boolean(isPrivate),
        dateRangeStart,
        dateRangeEnd,
      });
      qc.invalidateQueries({ queryKey: ['chatrooms'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      onClose();
      if (data?.data?._id) navigate(`/chat/${data.data._id}`);
    } catch (e) {
      setErr(extractApiError(e, 'Failed to create group.'));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-group-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 id="create-group-title" className="font-semibold text-slate-900">Create Travel Group</h2>
          <button onClick={onClose} aria-label="Close modal" className="rounded-lg p-1 hover:bg-slate-100 transition-colors">
            <X className="h-5 w-5 text-slate-400" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          {err && (
            <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-sm text-rose-700">
              {err}
            </p>
          )}

          <div>
            <label className="label-xs">Destination</label>
            <select className="input-sm" {...register('destinationId', { required: true })}>
              <option value="">Select destination…</option>
              {destinations?.map((d) => (
                <option key={d._id} value={d._id}>{d.name}, {d.country}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-xs">Group Name</label>
            <input className="input-sm" placeholder="e.g. Bali September Crew" {...register('name', { required: true })} />
          </div>

          <div>
            <label className="label-xs">Description</label>
            <textarea rows={2} className="input-sm resize-none" placeholder="Share your trip vibe and plans…" {...register('description')} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-xs">Travel Start</label>
              <input type="date" min={todayISO()} className="input-sm" {...register('dateRangeStart', { required: true })} />
            </div>
            <div>
              <label className="label-xs">Travel End</label>
              <input type="date" min={watch('dateRangeStart') || todayISO()} className="input-sm" {...register('dateRangeEnd', { required: true })} />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              {...register('isPrivate')}
            />
            {watch('isPrivate') ? (
              <span className="flex items-center gap-1">
                <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" /> Private group (invite-only)
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Globe className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Public group (anyone can join)
              </span>
            )}
          </label>

          {watch('isPrivate') && (
            <p className="text-xs text-slate-500">
              After creating the group, you can send invitations to users from inside the chat. They must accept the invitation to join.
            </p>
          )}

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating…</> : 'Create Group'}
          </button>
        </form>
      </div>
    </div>
  );
}
