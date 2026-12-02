import { useState } from 'react';
import { Check, ChevronDown, Hourglass, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { groupBySection, hasSections } from '@/lib/sections';

const STATUSES = {
  done: { Icon: Check, label: 'Done', badge: 'bg-done-soft text-done' },
  pending_review: { Icon: Hourglass, label: 'Awaiting review', badge: 'bg-review-soft text-review' },
  locked: { Icon: Lock, label: 'Locked', badge: 'bg-sunken text-ink-3' },
};

function StatusBadge({ status, number, isCurrent }) {
  const known = STATUSES[status];
  const tone = isCurrent && !known ? 'bg-brand text-on-brand' : (known?.badge ?? 'bg-sunken text-ink-2');
  return (
    <span aria-hidden="true" className={cn('grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs', tone)}>
      {known ? <known.Icon className="size-3.5" strokeWidth={2} /> : number}
    </span>
  );
}

function StepButton({ step, number, status, isCurrent, onClick }) {
  const label = STATUSES[status]?.label;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={status === 'locked'}
      aria-current={isCurrent ? 'step' : undefined}
      className={cn(
        'flex w-full cursor-pointer items-center gap-3 rounded-field px-2.5 py-2 text-left transition-colors duration-150',
        'focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed',
        isCurrent ? 'bg-raised shadow-e2 ring-1 ring-line' : 'hover:bg-hover disabled:hover:bg-transparent',
      )}
    >
      <StatusBadge status={status} number={number} isCurrent={isCurrent} />
      <span className="flex min-w-0 flex-col">
        <span className={cn('text-sm font-medium', status === 'locked' ? 'text-ink-3' : 'text-ink')}>{step.title}</span>
        {label && <span className="text-xs text-ink-3">{label}</span>}
      </span>
    </button>
  );
}

function SectionGroup({ group, number, statuses, current, open, onToggle, onSelect }) {
  const total = group.items.length;
  const done = statuses ? group.items.filter(({ index }) => statuses[index] === 'done').length : null;
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="mt-3 flex w-full cursor-pointer items-center justify-between gap-2 rounded-chip px-2.5 py-1.5 text-left hover:bg-hover focus-visible:outline-2 focus-visible:outline-focus"
      >
        <span className="flex min-w-0 items-baseline gap-2 text-[13px] font-medium text-ink-2">
          <span className="font-mono text-[11px] text-ink-3">{number}</span>
          {group.title ?? 'Other steps'}
        </span>
        <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-ink-3">
          {done === null ? total : `${done}/${total}`}
          <ChevronDown aria-hidden="true" className={cn('size-3.5 transition-transform duration-150', !open && '-rotate-90')} />
        </span>
      </button>
      {open && (
        <ol className="mt-1 flex flex-col gap-0.5">
          {group.items.map(({ step, index }, position) => (
            <li key={step.id}>
              <StepButton
                step={step}
                number={position + 1}
                status={statuses?.[index]}
                isCurrent={index === current}
                onClick={() => onSelect(index)}
              />
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

function RailTitle({ statuses }) {
  const done = statuses?.filter((status) => status === 'done').length;
  return (
    <div className="flex items-baseline justify-between px-2.5 pt-1 pb-2">
      <h2 className="text-base font-semibold">Steps</h2>
      {statuses && <span className="font-mono text-xs text-ink-3">{done} / {statuses.length} done</span>}
    </div>
  );
}

// `statuses` is optional: the recap and the admin preview have none, the live page passes one per step.
export default function StepIndex({ steps, statuses, current, onSelect }) {
  const [opened, setOpened] = useState(() => new Set());

  if (!hasSections(steps)) {
    return (
      <nav aria-label="Workshop steps">
        <RailTitle statuses={statuses} />
        <ol aria-label="Steps" className="flex flex-col gap-0.5">
          {steps.map((step, index) => (
            <li key={step.id}>
              <StepButton step={step} number={index + 1} status={statuses?.[index]} isCurrent={index === current} onClick={() => onSelect(index)} />
            </li>
          ))}
        </ol>
      </nav>
    );
  }

  function toggle(key) {
    const next = new Set(opened);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setOpened(next);
  }

  return (
    <nav aria-label="Workshop steps">
      <RailTitle statuses={statuses} />
      <ol aria-label="Steps" className="flex flex-col">
        {groupBySection(steps).map((group, position) => {
          const holdsCurrent = group.items.some(({ index }) => index === current);
          return (
            <SectionGroup
              key={group.key ?? 'unsorted'}
              group={group}
              number={position + 1}
              statuses={statuses}
              current={current}
              open={holdsCurrent || opened.has(group.key)}
              onToggle={() => toggle(group.key)}
              onSelect={onSelect}
            />
          );
        })}
      </ol>
    </nav>
  );
}
