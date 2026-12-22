import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  Plus, Trash2, ChevronDown, ChevronUp, Loader2, Save, X, Globe, Lock, Hotel, UtensilsCrossed, Compass,
} from 'lucide-react';

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const emptyActivity = () => ({ time: '', title: '', location: '', notes: '', cost: '' });
const emptyDay = (num) => ({ dayNumber: num, activities: [emptyActivity()] });

export default function ItineraryBuilder() {
  const { id }              = useParams();
  const { user }            = useAuth();
  const [searchParams]      = useSearchParams();
  const presetDestId        = searchParams.get('destinationId');
  const navigate            = useNavigate();
  const isEdit              = Boolean(id);
  const [saveErr, setSaveErr] = useState('');

  const { register, handleSubmit, control, reset, setValue, watch, formState: { isSubmitting } } = useForm({
    defaultValues: {
      title: '',
      image: '',
      destinationId: presetDestId || '',
      startDate: '',
      endDate: '',
      preferences: '',
      isPublic: false,
      days: [emptyDay(1)],
    },
  });

  const selectedDestId = watch('destinationId');
  const { fields: dayFields, append: appendDay, remove: removeDay } = useFieldArray({ control, name: 'days' });

  const { data: existingItin } = useQuery({
    queryKey: ['itinerary', id],
    queryFn:  () => api.get(`/itineraries/${id}`).then((r) => r.data.data),
    enabled:  isEdit,
  });

  const { data: recPlaces, isError: recError } = useQuery({
    queryKey: ['places', selectedDestId, 'rec'],
    queryFn:  () => api.get(`/places/destination/${selectedDestId}`, { params: { limit: 12 } }).then((r) => r.data.data),
    enabled:  Boolean(selectedDestId),
    retry: false,
  });

  useEffect(() => {
    if (existingItin) {
      reset({
        title:         existingItin.title,
        image:         existingItin.image || '',
        destinationId: existingItin.destinationId?._id || existingItin.destinationId || '',
        startDate:     existingItin.startDate ? String(existingItin.startDate).slice(0, 10) : '',
        endDate:       existingItin.endDate ? String(existingItin.endDate).slice(0, 10) : '',
        preferences:   (existingItin.preferences ?? []).join(', '),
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

  const addRecommended = (place) => {
    const current = watch('days.0.activities') || [];
    setValue('days.0.activities', [
      ...current.filter((a) => a.title?.trim()),
      {
        time: place.type === 'hotel' ? '02:00 PM' : place.type === 'restaurant' ? '07:00 PM' : '10:00 AM',
        title: place.name,
        location: place.type === 'hotel' ? 'Lodging' : place.type === 'restaurant' ? 'Dining' : 'Activity',
        notes: place.description || `Recommended ${place.type} (${place.priceRange || '$$'})`,
        cost: '',
      },
    ]);
  };

  const onSubmit = (values) => {
    setSaveErr('');
    if (!user) {
      setSaveErr('Please log in to save your itinerary.');
      return;
    }
    if (values.startDate && values.startDate < todayISO()) {
      setSaveErr('Trip start date cannot be before today.');
      return;
    }
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      setSaveErr('Trip end date cannot be before the start date.');
      return;
    }
    const payload = {
      ...values,
      image: values.image?.trim() || '',
      preferences: values.preferences
        ? values.preferences.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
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
    if (!payload.startDate) delete payload.startDate;
    if (!payload.endDate) delete payload.endDate;
    saveMutation.mutate(payload);
  };

  const inputCls = 'input-sm';

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
        <h1 className="page-heading">{isEdit ? 'Edit Itinerary' : 'New Itinerary'}</h1>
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
            <div className="sm:col-span-2">
              <label className="label-xs">Cover Image URL (optional)</label>
              <input
                type="url"
                className={inputCls}
                placeholder="https://images.unsplash.com/..."
                {...register('image')}
              />
              {watch('image') && (
                <div className="mt-2 h-32 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:w-64">
                  <img
                    src={watch('image')}
                    alt="Itinerary cover preview"
                    className="h-full w-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                </div>
              )}
            </div>
            <div>
              <label className="label-xs">Destination</label>
              <select className={inputCls} {...register('destinationId')}>
                <option value="">— Select destination —</option>
                {(destData ?? []).map((d) => (
                  <option key={d._id} value={d._id}>{d.name}, {d.country}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-xs">Preferences (comma-separated)</label>
              <input className={inputCls} placeholder="adventure, budget, food, beaches" {...register('preferences')} />
            </div>
            <div>
              <label className="label-xs">Start Date</label>
              <input type="date" min={todayISO()} className={inputCls} {...register('startDate')} />
            </div>
            <div>
              <label className="label-xs">End Date</label>
              <input type="date" min={watch('startDate') || todayISO()} className={inputCls} {...register('endDate')} />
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

        {/* Recommendations panel */}
        {selectedDestId && (
          <div className="card p-5 space-y-3 border-brand-200 bg-brand-50/40">
            <h2 className="text-sm font-semibold text-brand-900">
              Recommended Lodging, Dining & Activities
            </h2>
            {recError ? (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                Location unavailable — could not load recommendations for this destination.
              </p>
            ) : !recPlaces?.length ? (
              <p className="text-xs text-slate-500">No recommendations available yet for this destination.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {recPlaces.slice(0, 9).map((place) => (
                  <div key={place._id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-xs font-semibold text-slate-800 truncate">
                        {place.type === 'hotel'
                          ? <Hotel className="h-3.5 w-3.5 text-brand-600 shrink-0" aria-hidden="true" />
                          : place.type === 'activity'
                          ? <Compass className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                          : <UtensilsCrossed className="h-3.5 w-3.5 text-accent-600 shrink-0" aria-hidden="true" />}
                        <span className="truncate">{place.name}</span>
                      </p>
                      <p className="text-[11px] capitalize text-slate-500 mt-0.5">
                        {place.type === 'hotel' ? 'Lodging' : place.type === 'restaurant' ? 'Dining' : 'Activity'}
                        {place.priceRange ? ` · ${place.priceRange}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addRecommended(place)}
                      className="shrink-0 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100"
                    >
                      + Day 1
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {!user && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            You can plan and explore recommendations as a visitor.{' '}
            <Link to="/login" className="font-semibold text-brand-700 underline">Please log in</Link> to save your itinerary.
          </div>
        )}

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
