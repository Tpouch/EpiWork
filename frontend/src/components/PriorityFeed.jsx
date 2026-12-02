import { CircleCheck, CircleHelp, MessageSquare } from 'lucide-react';
import { formatTime } from '@/lib/formatTime';
import { cn } from '@/lib/utils';
import EmptyState from './EmptyState';

const KINDS = {
  help: { Icon: CircleHelp, circle: 'bg-help-soft text-help', label: 'needs help' },
  review: { Icon: MessageSquare, circle: 'bg-review-soft text-review', label: 'is awaiting review' },
};

export default function PriorityFeed({ items }) {
  if (items.length === 0) {
    return (
      <EmptyState icon={CircleCheck} title="All clear" text="Nothing needs attention right now." className="py-10" />
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => {
        const kind = KINDS[item.type] ?? KINDS.review;
        return (
          <li
            key={`${item.student?.id}-${item.workshopTitle}-${item.stepTitle}`}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-card bg-surface p-4 ring-1 ring-line"
          >
            <span aria-hidden="true" className={cn('grid size-9 place-items-center rounded-full', kind.circle)}>
              <kind.Icon className="size-[18px]" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{item.student?.name} {kind.label}</p>
              <p className="truncate text-xs text-ink-3">{item.workshopTitle} · {item.stepTitle}</p>
            </div>
            {item.updatedAt && (
              <time dateTime={new Date(item.updatedAt).toISOString()} className="font-mono text-xs text-ink-3">
                {formatTime(item.updatedAt)}
              </time>
            )}
          </li>
        );
      })}
    </ul>
  );
}
