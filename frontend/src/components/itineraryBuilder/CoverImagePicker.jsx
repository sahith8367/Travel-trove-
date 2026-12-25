import { Check, Image as ImageIcon } from 'lucide-react';

export function CoverBanner({ selectedImage, title, destinationName }) {
  return (
    <div className="relative h-52 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm sm:h-64">
      {selectedImage ? (
        <>
          <img
            key={selectedImage}
            src={selectedImage}
            alt={destinationName ? `${destinationName} selected cover` : 'Selected itinerary cover'}
            className="h-full w-full object-cover transition-opacity duration-300"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent px-4 py-3 text-white">
            <span className="text-sm font-semibold drop-shadow">
              {title || (destinationName ? `${destinationName} Trip` : 'Selected Cover Photo')}
            </span>
            <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-xs backdrop-blur-sm">
              Cover Selected
            </span>
          </div>
        </>
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
          <ImageIcon className="h-8 w-8" aria-hidden="true" />
          <p className="text-sm font-medium">Choose a cover image below to preview it here</p>
        </div>
      )}
    </div>
  );
}

export default function CoverImagePicker({ images, selectedImage, destinationName, onSelect }) {
  return (
    <div className="space-y-2.5 pt-1 border-t border-slate-100">
      <div className="flex items-center justify-between gap-2">
        <span className="label-xs mb-0">
          Choose Cover Image * {destinationName ? `(${destinationName})` : '(Featured)'}
        </span>
        <span className="text-xs text-slate-400">{images.length} photos available</span>
      </div>

      <div
        role="radiogroup"
        aria-label="Choose itinerary cover photo"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6"
      >
        {images.map((imgUrl, idx) => {
          const isSelected = selectedImage === imgUrl;
          return (
            <button
              key={imgUrl}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`Select ${destinationName || 'featured'} photo ${idx + 1}`}
              onClick={() => onSelect(imgUrl)}
              className={`group relative h-20 overflow-hidden rounded-xl border-2 transition-all focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                isSelected
                  ? 'border-brand-600 ring-2 ring-brand-500/30'
                  : 'border-transparent hover:border-brand-300'
              }`}
            >
              <img
                src={imgUrl}
                alt={`${destinationName || 'Destination'} option ${idx + 1}`}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                loading="lazy"
              />
              {isSelected && (
                <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white shadow">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
