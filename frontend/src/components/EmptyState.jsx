import { cn } from '@/lib/utils';

// Centered "nothing here" block: icon in a soft circle, title, one line, optional action.
export default function EmptyState({ icon: Icon, title, text, action, className }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-14 text-center ring-1 ring-line', className)}>
      <span className="grid size-14 place-items-center rounded-full bg-sunken text-ink-3">
        <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <p className="text-lg font-semibold">{title}</p>
      {text && <p className="max-w-sm text-sm text-ink-3">{text}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
