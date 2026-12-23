import { BookOpen, Sparkles, MapPin, Compass, CheckCircle2 } from 'lucide-react';

export default function DestinationOverview({ destination }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="card p-5">
        <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900">
          <BookOpen className="h-4 w-4 text-brand-600" aria-hidden="true" /> History
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          {destination.history || `${destination.name} offers a rich tapestry of local heritage and historic landmarks.`}
        </p>
      </div>

      <div className="card p-5">
        <h2 className="mb-2 flex items-center gap-2 font-bold text-slate-900">
          <Sparkles className="h-4 w-4 text-accent-600" aria-hidden="true" /> Culture
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          {destination.culture || `Explore authentic traditions, cuisine, and vibrant community life in ${destination.name}.`}
        </p>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
          <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" /> Top Attractions
        </h2>
        {(destination.attractions ?? []).length > 0 ? (
          <ul className="space-y-1.5 text-sm text-slate-700">
            {destination.attractions.map((item, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand-500 shrink-0" aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Attractions coming soon.</p>
        )}
      </div>

      <div className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
          <Compass className="h-4 w-4 text-accent-600" aria-hidden="true" /> Activities & Adventures
        </h2>
        {(destination.activities ?? []).length > 0 ? (
          <ul className="space-y-1.5 text-sm text-slate-700">
            {destination.activities.map((item, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-accent-500 shrink-0" aria-hidden="true" /> {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Activities coming soon.</p>
        )}
      </div>
    </div>
  );
}
