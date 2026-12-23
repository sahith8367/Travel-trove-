import { useState } from 'react';
import { useFieldArray } from 'react-hook-form';
import { Plus, Trash2, ChevronDown, ChevronUp, X } from 'lucide-react';

const emptyActivity = () => ({ time: '', title: '', location: '', notes: '', cost: '' });

export default function DaySection({ dayIdx, control, register, errors, removeDay, canRemove, inputCls }) {
  const [collapsed, setCollapsed] = useState(false);
  const { fields: actFields, append: appendAct, remove: removeAct } = useFieldArray({
    control,
    name: `days.${dayIdx}.activities`,
  });
  const dayErrors = errors?.days?.[dayIdx]?.activities;

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between bg-slate-50 border-b border-slate-200 px-5 py-3">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-2 font-semibold text-slate-800"
        >
          {collapsed ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronUp className="h-4 w-4 text-slate-500" />}
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
            {dayIdx + 1}
          </span>
          Day {dayIdx + 1}
        </button>

        {canRemove && (
          <button
            type="button"
            onClick={removeDay}
            aria-label={`Remove Day ${dayIdx + 1}`}
            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="p-5 space-y-3">
          {actFields.map((actField, actIdx) => {
            const actErr = dayErrors?.[actIdx];
            return (
              <div key={actField.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Activity {actIdx + 1}
                  </span>
                  {actFields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAct(actIdx)}
                      aria-label={`Remove Activity ${actIdx + 1}`}
                      className="rounded-lg p-0.5 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <input
                      required
                      placeholder="Title *"
                      className={inputCls}
                      {...register(`days.${dayIdx}.activities.${actIdx}.title`, { required: 'Activity title is required.' })}
                    />
                    {actErr?.title && <p className="field-error" role="alert">{actErr.title.message}</p>}
                  </div>
                  <div>
                    <input
                      required
                      placeholder="Time (09:00 AM) *"
                      className={inputCls}
                      {...register(`days.${dayIdx}.activities.${actIdx}.time`, { required: 'Time is required.' })}
                    />
                    {actErr?.time && <p className="field-error" role="alert">{actErr.time.message}</p>}
                  </div>
                  <div>
                    <input
                      required
                      placeholder="Location *"
                      className={inputCls}
                      {...register(`days.${dayIdx}.activities.${actIdx}.location`, { required: 'Location is required.' })}
                    />
                    {actErr?.location && <p className="field-error" role="alert">{actErr.location.message}</p>}
                  </div>
                  <div>
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Cost (₹) *"
                      className={inputCls}
                      {...register(`days.${dayIdx}.activities.${actIdx}.cost`, {
                        required: 'Cost is required.',
                        min: { value: 0, message: 'Cost cannot be negative.' },
                      })}
                    />
                    {actErr?.cost && <p className="field-error" role="alert">{actErr.cost.message}</p>}
                  </div>
                </div>

                <div>
                  <textarea
                    required
                    placeholder="Notes / tips… *"
                    rows={2}
                    className={`${inputCls} resize-none`}
                    {...register(`days.${dayIdx}.activities.${actIdx}.notes`, { required: 'Notes are required.' })}
                  />
                  {actErr?.notes && <p className="field-error" role="alert">{actErr.notes.message}</p>}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => appendAct(emptyActivity())}
            className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> Add Activity
          </button>
        </div>
      )}
    </div>
  );
}
