import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { buttonVariants } from './ui/button';
import { cn } from '@/lib/utils';

function Monogram({ workshop }) {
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

// Workshop bar: monogram, title and meta, optional middle content (`children`, e.g. progress) and actions.
export default function WorkshopHeader({ workshop, meta, action, backTo, children }) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card bg-surface px-3 py-3 shadow-e1 ring-1 ring-line sm:px-4">
      {backTo && (
        <Link to={backTo} aria-label="Back to my workshops" className={buttonVariants({ variant: 'secondary', size: 'icon-sm' })}>
          <ChevronLeft aria-hidden="true" />
        </Link>
      )}
      <Monogram workshop={workshop} />
      <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
        <h2 className="truncate text-base font-semibold">{workshop.title}</h2>
        {workshop.description && <p className="line-clamp-1 text-sm text-ink-2">{workshop.description}</p>}
        {meta && <p className="text-xs text-ink-3">{meta}</p>}
      </div>
      {children}
      {action}
    </header>
  );
}
