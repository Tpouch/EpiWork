import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './ui/tooltip';
import { LockOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { groupBySection, hasSections } from '@/lib/sections';
import { initials } from '@/lib/initials';

const STATUS_STYLES = {
  done: { className: 'bg-done-soft text-done ring-done', dot: 'bg-done', label: 'done with step' },
  pending_review: { className: 'bg-review-soft text-review ring-review', dot: 'bg-review', label: 'awaiting review' },
  available: { className: 'bg-surface text-ink ring-ink', dot: 'bg-ink', label: 'in progress' },
  locked: { className: 'bg-sunken text-ink-3 ring-locked', dot: 'bg-locked', label: 'not started' },
};
// Mirrors FLAG_MAX_ATTEMPTS of the backend, like the QCM threshold below.
const FLAG_LOCK_AT = 5;
const HELP_STYLE = { className: 'bg-help-soft text-help ring-help', dot: 'bg-help', label: 'needs help' };
const QCM_STYLE = { className: 'bg-danger-soft text-danger ring-danger', dot: 'bg-danger', label: 'failed a QCM twice' };
const FLAG_STYLE = { className: 'bg-danger-soft text-danger ring-danger', dot: 'bg-danger', label: 'locked out of a flag' };
const LEGEND = [STATUS_STYLES.available, STATUS_STYLES.pending_review, HELP_STYLE, QCM_STYLE, FLAG_STYLE, STATUS_STYLES.done];
const COLUMN_MIN = '3.5rem';


function currentPosition(progress) {
  const index = progress.findIndex((row) => row.status !== 'done');
  const stepIndex = index === -1 ? progress.length - 1 : index;
  return { stepIndex, row: progress[stepIndex] };
}

function styleFor(row) {
  if (row.step.questionType === 'flag' && row.failedAttempts >= FLAG_LOCK_AT) return FLAG_STYLE;
  if (row.step.questionType === 'qcm' && row.failedAttempts >= 2) return QCM_STYLE;
  return row.helpRequested ? HELP_STYLE : STATUS_STYLES[row.status] ?? STATUS_STYLES.locked;
}

function StudentDot({ student, stepIndex, row }) {
  const style = styleFor(row);
  const description = `${student.name} — step ${stepIndex + 1}, ${style.label}`;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={description}
            className={cn(
              'grid size-9 shrink-0 cursor-default place-items-center rounded-full text-xs font-semibold ring-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
              style.className,
            )}
          >
            {initials(student.name)}
          </button>
        }
      />
      <TooltipContent>{description}</TooltipContent>
    </Tooltip>
  );
}

function StepNumber({ step, number, onUnlockForAll }) {
  const base = 'flex h-7 items-center justify-center gap-1 rounded-chip font-mono text-xs text-ink-3';
  if (!step.hasSolution || !onUnlockForAll) {
    return <span className={base} title={step.title}>{number}</span>;
  }
  function confirmUnlock() {
    if (globalThis.confirm(`Unlock the solution of "${step.title}" for everyone in this session?`)) onUnlockForAll(step);
  }
  return (
    <button
      type="button"
      onClick={confirmUnlock}
      title={`${step.title}: unlock the solution for everyone`}
      className={cn(base, 'cursor-pointer transition-colors duration-150 hover:bg-brand hover:text-on-brand focus-visible:outline-2 focus-visible:outline-focus')}
    >
      <LockOpen className="size-3" strokeWidth={1.5} aria-hidden="true" />
      {number}
    </button>
  );
}

function Legend() {
  return (
    <ul aria-label="Legend" className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
      {LEGEND.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className={cn('size-2 rounded-full', item.dot)} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export default function ProgressRail({ workshop, studentsProgress, onUnlockForAll }) {
  const columns = workshop.steps.map(() => []);
  for (const { student, progress } of studentsProgress) {
    const { stepIndex, row } = currentPosition(progress);
    if (row) columns[stepIndex]?.push({ student, stepIndex, row });
  }
  // The step where most of the class currently is gets a darker column.
  const focusIndex = columns.reduce((best, dots, index) => (dots.length > columns[best].length ? index : best), 0);
  const grid = { gridTemplateColumns: `repeat(${workshop.steps.length}, minmax(${COLUMN_MIN}, 1fr))` };

  return (
    <TooltipProvider>
      <section aria-label="Class map" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">Class map</h2>
          <Legend />
        </div>
        <div className="overflow-x-auto">
          <div className="grid gap-1.5" style={grid}>
            {hasSections(workshop.steps) &&
              groupBySection(workshop.steps).map((group) => (
                <p
                  key={group.key ?? 'unsorted'}
                  title={group.title ?? ''}
                  style={{ gridColumn: `span ${group.items.length}` }}
                  className={cn('eyebrow truncate rounded-chip px-2.5 py-1.5', group.title && 'bg-sunken')}
                >
                  {group.title}
                </p>
              ))}
            {workshop.steps.map((step, index) => (
              <div
                key={step.id}
                className={cn(
                  'flex min-h-56 flex-col gap-2 rounded-[14px] p-1.5',
                  index === focusIndex && columns[index].length > 0 ? 'bg-sunken' : 'bg-canvas',
                )}
              >
                <div className="flex flex-1 flex-wrap-reverse content-start items-end justify-center gap-1.5 pt-1">
                  {columns[index].map((dot) => (
                    <StudentDot key={dot.student.id} {...dot} />
                  ))}
                </div>
                <StepNumber step={step} number={index + 1} onUnlockForAll={onUnlockForAll} />
              </div>
            ))}
          </div>
        </div>
        {onUnlockForAll && workshop.steps.some((step) => step.hasSolution) && (
          <p className="flex items-start gap-2 text-xs text-ink-3">
            <LockOpen className="mt-px size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            Click a step number with a lock to unlock its solution for the whole class. Hover an avatar for name, step and status.
          </p>
        )}
      </section>
    </TooltipProvider>
  );
}
