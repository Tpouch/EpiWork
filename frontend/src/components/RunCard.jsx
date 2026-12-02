import { Link } from 'react-router-dom';
import { ChevronRight, Star } from 'lucide-react';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { formatRunWindow } from '@/lib/formatTime';

// Shared by the header and the rows so the columns line up on md+ screens.
const COLUMNS = 'md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_5.5rem_minmax(0,1.4fr)_4.5rem_1rem]';

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export function RunListHeader() {
  return (
    <div aria-hidden="true" className={cn('hidden gap-4 bg-sunken px-5 py-2.5 md:grid', COLUMNS)}>
      <span className="eyebrow">Workshop</span>
      <span className="eyebrow">Date</span>
      <span className="eyebrow">Students</span>
      <span className="eyebrow">Completion</span>
      <span className="eyebrow">Rating</span>
    </div>
  );
}

function Completion({ finished, total }) {
  if (total === 0) return <span className="text-sm text-ink-3">—</span>;
  const percent = Math.round((finished / total) * 100);
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <span className="h-1.5 w-full max-w-28 overflow-hidden rounded-pill bg-sunken">
        <span className={cn('block h-full rounded-pill', percent === 100 ? 'bg-done' : 'bg-inverse')} style={{ width: `${percent}%` }} />
      </span>
      <span className="font-mono text-xs text-ink-2">{percent}%</span>
      <span className="sr-only">finished ({finished} of {total})</span>
    </span>
  );
}

function Rating({ run }) {
  if (run.ratingCount === 0) return <span className="text-sm text-ink-3">—<span className="sr-only">no rating</span></span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium">
      <Star aria-hidden="true" className="size-3.5 fill-current" strokeWidth={1.5} />
      {run.averageRating}
      <span className="sr-only">average, {plural(run.ratingCount, 'rating')}</span>
    </span>
  );
}

export default function RunCard({ run }) {
  const live = !run.endedAt;
  return (
    <Link
      to={`/history/${run.id}`}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-card bg-surface p-4 ring-1 ring-line transition-colors duration-150 hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
        'md:rounded-none md:px-5 md:py-3 md:ring-0',
        COLUMNS,
      )}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-brand-soft font-mono text-sm text-brand-ink">
          {run.workshop.icon || run.workshop.title.slice(0, 2)}
        </span>
        <span className="truncate text-[15px] font-medium">{run.workshop.title}</span>
        {live && <Badge variant="live" dot>Live</Badge>}
      </span>
      <ChevronRight aria-hidden="true" strokeWidth={1.5} className="col-start-2 row-start-1 size-4 text-ink-3 md:col-start-6" />
      <span className="col-span-2 truncate text-sm text-ink-2 md:col-span-1">{formatRunWindow(run)}</span>
      <span className="col-span-2 flex items-center gap-5 md:contents">
        <span className="text-sm">
          <span className="font-mono">{run.studentCount}</span>
          <span className="text-ink-3 md:sr-only"> {run.studentCount === 1 ? 'student' : 'students'}</span>
        </span>
        <span className="flex min-w-0 flex-1"><Completion finished={run.finishedCount} total={run.studentCount} /></span>
        <span><Rating run={run} /></span>
      </span>
    </Link>
  );
}
