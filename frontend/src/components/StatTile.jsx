import { cn } from '@/lib/utils';

// One row of a quiet stats list: colored dot, label, big number. `dotClassName` picks the dot color.
export default function StatTile({ value, label, dotClassName = 'bg-ink-3', className }) {
  return (
    <div className={cn('flex items-center justify-between gap-4 py-3', className)}>
      <span className="flex items-center gap-2.5 text-sm text-ink-2">
        <span aria-hidden="true" className={cn('size-1.5 rounded-full', dotClassName)} />
        {label}
      </span>
      <span className="font-mono text-2xl font-medium tracking-tight text-ink">{value}</span>
    </div>
  );
}
