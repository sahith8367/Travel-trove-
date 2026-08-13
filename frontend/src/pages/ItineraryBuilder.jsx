import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../api/axiosInstance.js';
import {
  Plus, Trash2, ChevronDown, ChevronUp, Sparkles, Loader2, Save, X, Globe, Lock,
} from 'lucide-react';

const emptyActivity = () => ({ time: '', title: '', location: '', notes: '', cost: '' });
const emptyDay = (num) => ({ dayNumber: num, activities: [emptyActivity()] });

// ── AI Generation Modal ───────────────────────────────────────────────────────
function AIModal({ destinationId, onResult, onClose }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr]         = useState('');
  const { register, handleSubmit } = useForm({ defaultValues: { days: 3, budget: '', interests: '' } });

  const onSubmit = async ({ days, budget, interests }) => {
    setLoading(true); setErr('');
    try {
      const interestsArr = interests.split(',').map((s) => s.trim()).filter(Boolean);
      const { data } = await api.post('/ai/generate-itinerary', {
        destinationId,
        days: Number(days),
        budget: budget ? Number(budget) : undefined,
        interests: interestsArr,
      });
      onResult(data.data);
      onClose();
    } catch (e) {
      setErr(e.response?.data?.message || 'Generation failed. Check GEMINI_API_KEY is set.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-100">
              <Sparkles className="h-4 w-4 text-brand-600" />
            </div>
            <span className="font-semibold text-slate-900">Generate with AI</span>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100 transition-colors">
            <X className="h-4 w-4 text-slate-400" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
          {err && <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-sm text-rose-700">{err}</p>}
          <div>
            <label className="label-xs">Number of Days</label>
            <input type="number" min="1" max="14" className="input-sm"
              {...register('days', { required: true, min: 1, max: 14 })} />
          </div>
          <div>
            <label className="label-xs">Total Budget (₹) — optional</label>
            <input type="number" min="0" placeholder="e.g. 30000" className="input-sm"
              {...register('budget')} />
          </div>
          <div>
            <label className="label-xs">Interests (comma-separated)</label>
            <input placeholder="food, culture, adventure" className="input-sm"
              {...register('interests')} />
          </div>
          <p className="text-xs text-slate-400">
            AI output will pre-fill the builder — review and edit before saving.
          </p>
          <button type="submit" disabled={loading}
            className="btn-primary w-full">
            {loading
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</>
              : <><Sparkles className="h-4 w-4" /> Generate</>
            }
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ItineraryBuilder() {
  const { id }              = useParams();
  const [searchParams]      = useSearchParams();
  const presetDestId        = searchParams.get('destinationId');
  const navigate            = useNavigate();
  const isEdit              = Boolean(id);
  const [showAI, setShowAI] = useState(false);
  const [saveErr, setSaveErr] = useState('');

  const { register, handleSubmit, control, reset, setValue, watch, formState: { isSubmitting } } = useForm({
    defaultValues: {
      title: '',
      destinationId: presetDestId || '',
      isPublic: false,
      days: [emptyDay(1)],
    },
  });

  const { fields: dayFields, append: appendDay, remove: removeDay } = useFieldArray({ control, name: 'days' });

  const { data: existingItin } = useQuery({
    queryKey: ['itinerary', id],
    queryFn:  () => api.get(`/itineraries/${id}`).then((r) => r.data.data),
    enabled:  isEdit,
  });

  useEffect(() => {
    if (existingItin) {
      reset({
        title:         existingItin.title,
        destinationId: existingItin.destinationId?._id || existingItin.destinationId || '',
        isPublic:      existingItin.isPublic,
        days:          existingItin.days?.length > 0 ? existingItin.days.map((d) => ({
          dayNumber:   d.dayNumber,
          activities:  d.activities.map((a) => ({
            time:     a.time || '',
            title:    a.title || '',
            location: a.location || '',
            notes:    a.notes || '',
            cost:     a.cost ?? '',
          })),
        })) : [emptyDay(1)],
      });
    }
  }, [existingItin, reset]);

  const { data: destData } = useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn:  () => api.get('/destinations', { params: { limit: 50 } }).then((r) => r.data.data),
  });

  const saveMutation = useMutation({
    mutationFn: (body) =>
      isEdit
        ? api.put(`/itineraries/${id}`, body).then((r) => r.data)
        : api.post('/itineraries', body).then((r) => r.data),
    onSuccess: (d) => navigate(`/itineraries/${d.data._id}`),
    onError:   (err) => setSaveErr(err.response?.data?.message || 'Save failed.'),
  });

  const onSubmit = (values) => {
    setSaveErr('');
    const payload = {
      ...values,
      days: values.days.map((day, i) => ({
        ...day,
        dayNumber: i + 1,
        activities: day.activities.map((a) => ({
          ...a,
          cost: a.cost !== '' ? Number(a.cost) : undefined,
        })),
      })),
    };
    if (!payload.destinationId) delete payload.destinationId;
    saveMutation.mutate(payload);
  };

  const handleAIResult = (aiData) => {
    if (aiData.suggestedTitle && !watch('title')) {
      setValue('title', aiData.suggestedTitle);
    }
    if (aiData.destinationId && !watch('destinationId')) {
      setValue('destinationId', aiData.destinationId);
    }
    setValue('days', aiData.days.map((d) => ({
      dayNumber: d.dayNumber,
      activities: d.activities.map((a) => ({
        time:     a.time     || '',
        title:    a.title    || '',
        location: a.location || '',
        notes:    a.notes    || '',
        cost:     a.cost     ?? '',
      })),
    })));
  };

  const inputCls = 'input-sm';

  return (
    <div>
      {showAI && (
        <AIModal
          destinationId={watch('destinationId')}
          onResult={handleAIResult}
          onClose={() => setShowAI(false)}
        />
      )}

      <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
        <h1 className="page-heading">{isEdit ? 'Edit Itinerary' : 'New Itinerary'}</h1>
        <button
          type="button"
          onClick={() => setShowAI(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-brand-700 hover:to-brand-600 transition-all"
        >
          <Sparkles className="h-4 w-4" /> Generate with AI
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Meta */}
        <div className="card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-xs">Title *</label>
              <input
                className={inputCls}
                placeholder="My Bali Adventure"
                {...register('title', { required: 'Title is required' })}
              />
            </div>
            <div>
              <label className="label-xs">Destination</label>
              <select className={inputCls} {...register('destinationId')}>
                <option value="">— None —</option>
                {(destData ?? []).map((d) => (
                  <option key={d._id} value={d._id}>{d.name}, {d.country}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="label-xs mt-0">Visibility</span>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  {...register('isPublic')}
                />
                <span className="flex items-center gap-1 text-sm text-slate-700">
                  {watch('isPublic')
                    ? <><Globe className="h-3.5 w-3.5 text-emerald-600" /> Public</>
                    : <><Lock className="h-3.5 w-3.5 text-slate-400" /> Private</>
                  }
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Days */}
        <div className="space-y-4">
          {dayFields.map((dayField, dayIdx) => (
            <DaySection
              key={dayField.id}
              dayIdx={dayIdx}
              control={control}
              register={register}
              removeDay={() => removeDay(dayIdx)}
              canRemove={dayFields.length > 1}
              inputCls={inputCls}
            />
          ))}

          <button
            type="button"
            onClick={() => appendDay(emptyDay(dayFields.length + 1))}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-brand-300 py-3 text-sm font-medium text-brand-600 hover:bg-brand-50 transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Day
          </button>
        </div>

        {saveErr && (
          <p className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{saveErr}</p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isSubmitting || saveMutation.isPending}
            className="btn-primary gap-2"
          >
            {(isSubmitting || saveMutation.isPending)
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <Save className="h-4 w-4" />
            }
            {isEdit ? 'Save Changes' : 'Create Itinerary'}
          </button>
          <Link to="/itineraries" className="text-sm font-medium text-slate-500 hover:text-slate-700">Cancel</Link>
        </div>
      </form>
    </div>
  );
}

function DaySection({ dayIdx, control, register, removeDay, canRemove, inputCls }) {
  const [collapsed, setCollapsed] = useState(false);
  const { fields: actFields, append: appendAct, remove: removeAct } = useFieldArray({
    control,
    name: `days.${dayIdx}.activities`,
  });

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between bg-slate-50 border-b border-slate-200 px-5 py-3">
        <button type="button" onClick={() => setCollapsed((c) => !c)} className="flex items-center gap-2 font-semibold text-slate-800">
          {collapsed ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronUp className="h-4 w-4 text-slate-500" />}
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
            {dayIdx + 1}
          </span>
          Day {dayIdx + 1}
        </button>
        {canRemove && (
          <button type="button" onClick={removeDay} className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="p-5 space-y-3">
          {actFields.map((actField, actIdx) => (
            <div key={actField.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Activity {actIdx + 1}</span>
                {actFields.length > 1 && (
                  <button type="button" onClick={() => removeAct(actIdx)} className="rounded-lg p-0.5 text-slate-400 hover:text-rose-500 transition-colors">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input placeholder="Title *" className={inputCls}
                  {...register(`days.${dayIdx}.activities.${actIdx}.title`, { required: true })} />
                <input placeholder="Time (09:00 AM)" className={inputCls}
                  {...register(`days.${dayIdx}.activities.${actIdx}.time`)} />
                <input placeholder="Location" className={inputCls}
                  {...register(`days.${dayIdx}.activities.${actIdx}.location`)} />
                <input type="number" placeholder="Cost (₹)" className={inputCls}
                  {...register(`days.${dayIdx}.activities.${actIdx}.cost`)} />
              </div>
              <textarea placeholder="Notes / tips…" rows={2} className={`${inputCls} resize-none`}
                {...register(`days.${dayIdx}.activities.${actIdx}.notes`)} />
            </div>
          ))}
          <button type="button" onClick={() => appendAct(emptyActivity())}
            className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 transition-colors">
            <Plus className="h-3.5 w-3.5" /> Add Activity
          </button>
        </div>
      )}
    </div>
  );
}
