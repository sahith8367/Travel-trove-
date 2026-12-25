import { todayISO } from '../../utils/date.js';
import CoverImagePicker from './CoverImagePicker.jsx';

export default function TripDetailsSection({
  register,
  errors,
  destinations,
  galleryImages,
  selectedImage,
  destinationName,
  onSelectImage,
  startDate,
  tripDayCount,
}) {
  return (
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
            {(destinations ?? []).map((d) => (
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
        destinationName={destinationName}
        onSelect={onSelectImage}
      />

      <div className="grid gap-4 sm:grid-cols-2 sm:items-start pt-1 border-t border-slate-100">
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
      </div>
    </div>
  );
}
