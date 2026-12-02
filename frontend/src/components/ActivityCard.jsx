import { Check, CircleHelp, Flag, LockOpen, MessageSquare, TriangleAlert } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { formatTime } from '@/lib/formatTime';
import { useAsyncAction } from '@/lib/useAsyncAction';

const KINDS = {
  help: { Icon: CircleHelp, tone: 'bg-help-soft text-help', action: 'Mark resolved', closedLabel: 'resolved' },
  qcm: { Icon: TriangleAlert, tone: 'bg-danger-soft text-danger', action: 'Mark resolved', closedLabel: 'resolved' },
  flag: { Icon: Flag, tone: 'bg-danger-soft text-danger', action: 'Unlock', closedLabel: 'unlocked' },
  review: { Icon: MessageSquare, tone: 'bg-review-soft text-review', action: 'Approve', closedLabel: 'approved' },
  answer: { Icon: MessageSquare, tone: 'bg-info-soft text-info' },
  done: { Icon: Check, tone: 'bg-done-soft text-done' },
};

function kindOf(event) {
  if (event.type === 'qcm_failed') return 'qcm';
  if (event.type === 'flag_locked') return 'flag';
  if (event.type === 'help_requested') return 'help';
  if (event.type === 'checkpoint_submitted') return 'review';
  return event.answer ? 'answer' : 'done';
}

function titleOf(event, kind) {
  const name = event.student.name;
  if (kind === 'help') return event.open ? `${name} needs help` : `${name} needed help`;
  if (kind === 'qcm') return `${name} failed a QCM twice`;
  if (kind === 'flag') return `${name} is locked out of a flag`;
  if (kind === 'review') return `${name} answered a checkpoint`;
  if (kind === 'answer') return `${name} answered a question`;
  return `${name} marked step ${event.step.number} done`;
}

function detailsOf(event, kind) {
  const parts = [`Step ${event.step.number} · ${event.step.title}`];
  if (event.closedAt) parts.push(`${KINDS[kind].closedLabel} at ${formatTime(event.closedAt)}`);
  else if (kind === 'review') parts.push('awaiting your review');
  return parts.join(' · ');
}

export default function ActivityCard({ event, onAction, onUnlockSolution }) {
  const kind = kindOf(event);
  const { Icon, tone, action } = KINDS[kind];
  const { busy, error, run } = useAsyncAction(onAction);
  const unlock = useAsyncAction(onUnlockSolution);
  const canUnlock = kind === 'help' && event.open && event.step?.hasSolution;
  return (
    <article
      className={cn(
        'grid grid-cols-[2.25rem_1fr_auto] items-start gap-x-3.5 rounded-card bg-surface p-4 ring-1 ring-line',
        event.closedAt && 'opacity-60',
      )}
    >
      <span aria-hidden="true" className={cn('grid size-9 place-items-center rounded-full', tone)}>
        <Icon className="size-[18px]" strokeWidth={1.5} />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-sm font-semibold">{titleOf(event, kind)}</p>
        <p className="text-xs text-ink-3">{detailsOf(event, kind)}</p>
        {event.answer && (
          <blockquote className="mt-2 rounded-field bg-sunken px-3 py-2.5 font-mono text-[13px] leading-relaxed break-words text-ink-2">
            {kind === 'qcm' ? `Last answer: ${event.answer}` : event.answer}
          </blockquote>
        )}
        {event.open && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Button size="xs" disabled={busy} onClick={() => run(event)}>
              {action}
            </Button>
            {canUnlock && (
              <Button size="xs" variant="secondary" disabled={busy || unlock.busy} onClick={() => unlock.run(event)}>
                <LockOpen aria-hidden="true" />
                Unlock solution
              </Button>
            )}
          </div>
        )}
        {(error || unlock.error) && <p role="alert" className="mt-1 text-xs text-danger">{error || unlock.error}</p>}
      </div>
      <time dateTime={new Date(event.createdAt).toISOString()} className="font-mono text-xs text-ink-3 tabular-nums">
        {formatTime(event.createdAt)}
      </time>
    </article>
  );
}
