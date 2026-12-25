import { useEffect, useRef, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Loader2, Save } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useItinerary } from '../hooks/useItineraries.js';
import { useDestinationOptions, useDestinationPlaces } from '../hooks/useDestinations.js';
import { itineraryService } from '../services/itineraryService.js';
import { getGalleryForDestination } from '../utils/destinationImages.js';
import { countTripDays, todayISO, splitCommaList, toDateInput } from '../utils/date.js';
import { emptyDay } from '../utils/constants.js';
import { extractApiError, getPlaceLabel } from '../utils/format.js';
import AuthPromptModal from '../components/itineraryBuilder/AuthPromptModal.jsx';
import { CoverBanner } from '../components/itineraryBuilder/CoverImagePicker.jsx';
import TripDetailsSection from '../components/itineraryBuilder/TripDetailsSection.jsx';
import RecommendationsPanel from '../components/itineraryBuilder/RecommendationsPanel.jsx';
import DaySection from '../components/itineraryBuilder/DaySection.jsx';
import TripCostSummary from '../components/itineraryBuilder/TripCostSummary.jsx';

export default function ItineraryBuilder() {
  const { id } = useParams();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const presetDestId = searchParams.get('destinationId');
  const navigate = useNavigate();
  const qc = useQueryClient();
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

  const tripDayCount = countTripDays(startDate, endDate);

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

  const { data: existingItin } = useItinerary(id, isEdit);
  const { data: destData } = useDestinationOptions();
  const { data: recPlaces, isError: recError } = useDestinationPlaces(
    selectedDestId,
    { limit: 12 },
    { queryKey: ['places', selectedDestId, 'rec'], enabled: Boolean(selectedDestId), retry: false }
  );

  useEffect(() => {
    if (!existingItin) return;
    reset({
      title: existingItin.title,
      image: existingItin.image || '',
      destinationId: existingItin.destinationId?._id || existingItin.destinationId || '',
      startDate: toDateInput(existingItin.startDate),
      endDate: toDateInput(existingItin.endDate),
      preferences: (existingItin.preferences ?? []).join(', '),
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
    mutationFn: (body) => (isEdit ? itineraryService.update(id, body) : itineraryService.create(body)),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      navigate(`/itineraries/${d.data._id}`);
    },
    onError: (err) => setSaveErr(extractApiError(err, 'Save failed.')),
  });

  const addRecommended = (place, dayIdx = targetDayIdx) => {
    const safeIdx = Math.min(Math.max(0, dayIdx), Math.max(0, dayFields.length - 1));
    const current = getValues(`days.${safeIdx}.activities`) || [];
    const nextActivities = [
      ...current.filter((a) => a?.title?.trim()),
      {
        time: place.type === 'hotel' ? '02:00 PM' : place.type === 'restaurant' ? '07:00 PM' : '10:00 AM',
        title: place.name,
        location: getPlaceLabel(place.type),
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

        <TripDetailsSection
          register={register}
          errors={errors}
          destinations={destData}
          galleryImages={galleryImages}
          selectedImage={selectedImage}
          destinationName={selectedDest?.name}
          onSelectImage={(url) => setValue('image', url, { shouldDirty: true })}
          startDate={startDate}
          tripDayCount={tripDayCount}
        />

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
              : <Save className="h-4 w-4" />}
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
