import { Star } from 'lucide-react';

export default function StarRating({ rating = 0 }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((num) => (
        <Star
          key={num}
          className={`h-3.5 w-3.5 ${
            num <= Math.round(rating)
              ? 'text-amber-400 fill-amber-400'
              : 'text-slate-200 fill-slate-200'
          }`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
