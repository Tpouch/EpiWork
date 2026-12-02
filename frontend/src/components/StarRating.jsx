import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

const VALUES = [1, 2, 3, 4, 5];

export function StarDisplay({ value }) {
  return (
    <span role="img" aria-label={`${value} out of 5`} className="inline-flex gap-0.5 align-middle">
      {VALUES.map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          strokeWidth={1.5}
          className={cn('size-4', n <= value ? 'fill-brand text-brand-ink' : 'text-line-strong')}
        />
      ))}
    </span>
  );
}

// Real radio inputs, so keyboard (Tab, arrows) and screen readers work without extra code.
export default function StarRating({ value, onChange, labelledBy, name = 'rating' }) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex gap-1">
      {VALUES.map((n) => {
        const lit = n <= (value ?? 0);
        return (
          <label
            key={n}
            className="grid size-11 cursor-pointer place-items-center rounded-pill transition-colors duration-150 hover:bg-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-focus"
          >
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              aria-label={`${n} star${n === 1 ? '' : 's'}`}
              className="sr-only"
            />
            <Star
              aria-hidden="true"
              strokeWidth={1.5}
              className={cn('size-7 transition-colors duration-150', lit ? 'fill-brand text-brand-ink' : 'text-line-strong')}
            />
          </label>
        );
      })}
    </div>
  );
}
