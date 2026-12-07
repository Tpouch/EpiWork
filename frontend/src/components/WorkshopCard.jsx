import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';

// Workshop tile: its emoji icon, or the first two letters of its title.
export function WorkshopMonogram({ workshop }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-[14px] bg-brand-soft text-brand-ink',
        workshop.icon ? 'text-xl' : 'font-mono text-sm',
      )}
    >
      {workshop.icon || workshop.title.slice(0, 2)}
    </span>
  );
}

function StatusBadge({ workshop }) {
  if (workshop.isActive) return <Badge variant="live" dot>Live now</Badge>;
  if (workshop.finished) return <Badge variant="done" dot>Finished</Badge>;
  if (workshop.ended) return <Badge variant="neutral">Ended</Badge>;
  return null;
}

// The whole card opens the workshop (stretched button); `action` is an optional
// separate button in the footer, `children` an optional block above the footer (e.g. progress).
export default function WorkshopCard({ workshop, meta, onOpen, action, children }) {
  return (
    <article className="relative rounded-shell bg-shell p-1.5 ring-1 ring-hairline transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-e2">
      <div className="flex h-full flex-col gap-4 rounded-card bg-surface p-5 shadow-[var(--shadow-bezel),var(--shadow-e1)]">
        <div className="flex items-start justify-between gap-3">
          <WorkshopMonogram workshop={workshop} />
          <StatusBadge workshop={workshop} />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold leading-snug">
            <button
              type="button"
              onClick={onOpen}
              className="cursor-pointer text-left after:absolute after:inset-0 after:rounded-shell focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-focus"
            >
              {workshop.title}
            </button>
          </h3>
          {workshop.description && <p className="line-clamp-2 text-sm text-ink-2">{workshop.description}</p>}
        </div>
        <div className="mt-auto flex flex-col gap-3">
          {children}
          <div className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate font-mono text-xs text-ink-3">{meta}</span>
            {action && <div className="relative z-10 shrink-0">{action}</div>}
          </div>
        </div>
      </div>
    </article>
  );
}
