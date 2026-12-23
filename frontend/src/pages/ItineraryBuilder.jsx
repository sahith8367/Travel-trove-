import { useEffect, useRef, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Plus, Loader2, Save, Globe, Lock } from 'lucide-react';
import { api } from '../api/axiosInstance.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getGalleryForDestination } from '../data/destinationImages.js';
import { todayISO, splitCommaList } from '../utils/date.js';
import TripCostSummary from '../components/TripCostSummary.jsx';
import AuthPromptModal from '../components/itinerary/AuthPromptModal.jsx';
import CoverImagePicker, { CoverBanner } from '../components/itinerary/CoverImagePicker.jsx';
import RecommendationsPanel from '../components/itinerary/RecommendationsPanel.jsx';
import DaySection from '../components/itinerary/DaySection.jsx';

const emptyDay = (num) => ({
  dayNumber: num,
  activities: [{ time: '', title: '', location: '', notes: '', cost: '' }],
});

export default function ItineraryBuilder() {
  const { id } = useParams();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const presetDestId = searchParams.get('destinationId');
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [saveErr, setSaveErr] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [targetDayIdx, setTargetDayIdx] = useState(0);
  const [addedMsg, setAddedMsg] = useState('');
  const prevRangeRef = useRef('');

  const { register, handleSubmit, control, reset, setValue, getValues, watch, formState: { errors, isSubmitting } } = useForm({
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
  const selectedImage = watch('image');
  const startDate = watch('startDate');
  const endDate = watch('endDate');

  const { fields: dayFields, append: appendDay, remove: removeDay, replace: replaceDays } = useFieldArray({
    control,
    name: 'days',
  });

  // Compute inclusive day count from selected date range (capped at 30 days).
  const tripDayCount = (() => {
    if (!startDate || !endDate) return null;
    const s = new Date(startDate + 'T00:00:00');
    const e = new Date(endDate + 'T00:00:00');
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return null;
    return Math.min(30, Math.floor((e - s) / 86400000) + 1);
  })();

  useEffect(() => {
    if (!tripDayCount) return;
    const rangeKey = `${startDate}|${endDate}`;
    if (prevRangeRef.current === rangeKey) return;
    prevRangeRef.current = rangeKey;

    const currentDays = getValues('days') || [];
    if (currentDays.length === tripDayCount) return;

    const nextDays = Array.from({ length: tripDayCount }, (_, i) =>
      currentDays[i] ? { ...currentDays[i], dayNumber: i + 1 } : emptyDay(i + 1)
    );
    replaceDays(nextDays);
  }, [tripDayCount, startDate, endDate, getValues, replaceDays]);

  useEffect(() => {
    if (targetDayIdx >= dayFields.length) {
      setTargetDayIdx(Math.max(0, dayFields.length - 1));
    }
  }, [dayFields.length, targetDayIdx]);

  const { data: existingItin } = useQuery({
    queryKey: ['itinerary', id],
    queryFn: () => api.get(`/itineraries/${id}`).then((r) => r.data.data),
    enabled: isEdit,
  });

  const { data: destData } = useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn: () => api.get('/destinations', { params: { limit: 50 } }).then((r) => r.data.data),
  });

  const { data: recPlaces, isError: recError } = useQuery({
    queryKey: ['places', selectedDestId, 'rec'],
    queryFn: () => api.get(`/places/destination/${selectedDestId}`, { params: { limit: 12 } }).then((r) => r.data.data),
    enabled: Boolean(selectedDestId),
    retry: false,
  });

  useEffect(() => {
    if (!existingItin) return;
    reset({
      title: existingItin.title,
      image: existingItin.image || '',
      destinationId: existingItin.destinationId?._id || existingItin.destinationId || '',
      startDate: existingItin.startDate ? String(existingItin.startDate).slice(0, 10) : '',
      endDate: existingItin.endDate ? String(existingItin.endDate).slice(0, 10) : '',
      preferences: (existingItin.preferences ?? []).join(', '),
      isPublic: existingItin.isPublic,
      days: existingItin.days?.length
        ? existingItin.days.map((d) => ({
            dayNumber: d.dayNumber,
            activities: d.activities.map((a) => ({
              time: a.time || '',
              title: a.title || '',
              location: a.location || '',
              notes: a.notes || '',
              cost: a.cost ?? '',
            })),
          }))
        : [emptyDay(1)],
    });
  }, [existingItin, reset]);

  const selectedDest = (destData ?? []).find((d) => d._id === selectedDestId);
  const galleryImages = getGalleryForDestination(selectedDest?.name);

  useEffect(() => {
    if (!selectedDestId || !selectedDest || isEdit) return;
    const list = getGalleryForDestination(selectedDest.name);
    if (!selectedImage || !list.includes(selectedImage)) {
      setValue('image', list[0]);
    }
  }, [selectedDestId, selectedDest, isEdit, selectedImage, setValue]);

  const saveMutation = useMutation({
    mutationFn: (body) =>
      isEdit
        ? api.put(`/itineraries/${id}`, body).then((r) => r.data)
        : api.post('/itineraries', body).then((r) => r.data),
    onSuccess: (d) => navigate(`/itineraries/${d.data._id}`),
    onError: (err) => setSaveErr(err.response?.data?.message || 'Save failed.'),
  });

  const addRecommended = (place, dayIdx = targetDayIdx) => {
    const safeIdx = Math.min(Math.max(0, dayIdx), Math.max(0, dayFields.length - 1));
    const current = getValues(`days.${safeIdx}.activities`) || [];
    const nextActivities = [
      ...current.filter((a) => a?.title?.trim()),
      {
        time: place.type === 'hotel' ? '02:00 PM' : place.type === 'restaurant' ? '07:00 PM' : '10:00 AM',
        title: place.name,
        location: place.type === 'hotel' ? 'Lodging' : place.type === 'restaurant' ? 'Dining' : 'Activity',
        notes: place.description || `Recommended ${place.type} (${place.priceRange || '$$'})`,
        cost: '',
      },
    ];
    setValue(`days.${safeIdx}.activities`, nextActivities, { shouldDirty: true, shouldValidate: false });
    setAddedMsg(`Added "${place.name}" to Day ${safeIdx + 1}`);
    setTimeout(() => setAddedMsg(''), 2500);
  };

  const onSubmit = (values) => {
    setSaveErr('');
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!values.image?.trim()) {
      setSaveErr('Please select a cover image for your itinerary.');
      return;
    }
    if (!values.startDate || !values.endDate) {
      setSaveErr('Start date and end date are required.');
      return;
    }
    if (values.startDate < todayISO()) {
      setSaveErr('Trip start date cannot be before today.');
      return;
    }
    if (values.endDate < values.startDate) {
      setSaveErr('Trip end date cannot be before the start date.');
      return;
    }

    saveMutation.mutate({
      ...values,
      image: values.image.trim(),
      preferences: splitCommaList(values.preferences),
      days: values.days.map((day, i) => ({
        ...day,
        dayNumber: i + 1,
        activities: day.activities.map((a) => ({ ...a, cost: Number(a.cost) })),
      })),
    });
  };

  return (
    <div className="w-full">
      {showAuthModal && <AuthPromptModal onClose={() => setShowAuthModal(false)} />}

      <div className="mb-6">
        <h1 className="page-heading">{isEdit ? 'Edit Itinerary' : 'Plan Your Trip'}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Set your destination, dates, and preferences, then build your day-by-day plan.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <CoverBanner
          selectedImage={selectedImage}
          title={watch('title')}
          destinationName={selectedDest?.name}
        />

        {/* Trip Details */}
        <div className="card p-5 sm:p-6 space-y-5">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Trip Details</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="itin-title" className="label-xs">Title *</label>
              <input
                id="itin-title"
                required
                className="input"
                placeholder="My Adventure Trip"
                {...register('title', { required: 'Title is required.' })}
              />
              {errors.title && <p className="field-error" role="alert">{errors.title.message}</p>}
            </div>

            <div>
              <label htmlFor="itin-dest" className="label-xs">Destination *</label>
              <select
                id="itin-dest"
                required
                className="input"
                {...register('destinationId', { required: 'Destination is required.' })}
              >
                <option value="">— Select destination —</option>
                {(destData ?? []).map((d) => (
                  <option key={d._id} value={d._id}>{d.name}, {d.country}</option>
                ))}
              </select>
              {errors.destinationId && <p className="field-error" role="alert">{errors.destinationId.message}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="itin-prefs" className="label-xs">Preferences (comma-separated) *</label>
              <input
                id="itin-prefs"
                required
                className="input"
                placeholder="adventure, budget, food, beaches"
                {...register('preferences', { required: 'Preferences are required.' })}
              />
              {errors.preferences && <p className="field-error" role="alert">{errors.preferences.message}</p>}
            </div>
          </div>

          <CoverImagePicker
            images={galleryImages}
            selectedImage={selectedImage}
            destinationName={selectedDest?.name}
            onSelect={(url) => setValue('image', url, { shouldDirty: true })}
          />

          <div className="grid gap-4 sm:grid-cols-3 sm:items-start pt-1 border-t border-slate-100">
            <div>
              <label htmlFor="itin-start" className="label-xs">Start Date *</label>
              <input
                id="itin-start"
                type="date"
                required
                min={todayISO()}
                className="input"
                {...register('startDate', {
                  required: 'Start date is required.',
                  validate: (v) => v >= todayISO() || 'Trip start date cannot be before today.',
                })}
              />
              {errors.startDate && <p className="field-error" role="alert">{errors.startDate.message}</p>}
            </div>

            <div>
              <label htmlFor="itin-end" className="label-xs">
                End Date *
                {tripDayCount ? (
                  <span className="ml-2 font-semibold text-brand-700">
                    ({tripDayCount} day{tripDayCount !== 1 ? 's' : ''})
                  </span>
                ) : null}
              </label>
              <input
                id="itin-end"
                type="date"
                required
                min={startDate || todayISO()}
                className="input"
                {...register('endDate', {
                  required: 'End date is required.',
                  validate: (v) => !startDate || v >= startDate || 'End date cannot be before start date.',
                })}
              />
              {errors.endDate && <p className="field-error" role="alert">{errors.endDate.message}</p>}
            </div>

            <div className="sm:mt-5 flex h-[42px] items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5">
              <span className="text-xs font-medium text-slate-600">Visibility</span>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  {...register('isPublic')}
                />
                <span className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                  {watch('isPublic')
                    ? <><Globe className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Public</>
                    : <><Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" /> Private</>
                  }
                </span>
              </label>
            </div>
          </div>
        </div>

        {selectedDestId && (
          <RecommendationsPanel
            places={recPlaces}
            isError={recError}
            dayFields={dayFields}
            targetDayIdx={targetDayIdx}
            setTargetDayIdx={setTargetDayIdx}
            addedMsg={addedMsg}
            onAdd={addRecommended}
          />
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
              errors={errors}
              removeDay={() => removeDay(dayIdx)}
              canRemove={dayFields.length > 1}
              inputCls="input"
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

        <TripCostSummary control={control} />

        {saveErr && (
          <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {saveErr}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type={user ? 'submit' : 'button'}
            onClick={() => { if (!user) setShowAuthModal(true); }}
            disabled={isSubmitting || saveMutation.isPending}
            className="btn-primary gap-2"
          >
            {(isSubmitting || saveMutation.isPending)
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <Save className="h-4 w-4" />
            }
            {isEdit ? 'Save Changes' : 'Create Itinerary'}
          </button>
          <Link to={user ? '/itineraries' : '/'} className="text-sm font-medium text-slate-500 hover:text-slate-700">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
