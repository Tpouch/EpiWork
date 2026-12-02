import { useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import Markdown from './Markdown';
import { cn } from '@/lib/utils';

function tabsFor(step) {
  const tabs = [{ id: 'instructions', label: 'Instructions' }];
  if (step.hint) tabs.push({ id: 'hint', label: 'Hint' });
  if (step.hasSolution || step.solution) tabs.push({ id: 'solution', label: 'Solution', locked: !step.solution });
  return tabs;
}

function LockedSolution({ action }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-panel bg-sunken p-6">
      <span className="grid size-10 place-items-center rounded-full bg-surface text-ink-2">
        <Lock className="size-4" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <p className="text-[15px] leading-relaxed text-ink-2">
        <strong className="font-semibold text-ink">The solution is locked.</strong> Try the hint first. Still stuck? Ask for
        help: the host will come and see you, and can unlock the solution for you.
      </p>
      {action}
    </div>
  );
}

function TabBody({ step, tab, lockedAction }) {
  if (tab.id === 'hint') return <Markdown>{step.hint}</Markdown>;
  if (tab.id === 'solution') return tab.locked ? <LockedSolution action={lockedAction} /> : <Markdown>{step.solution}</Markdown>;
  return <Markdown>{step.content}</Markdown>;
}

export default function StepTabs({ step, lockedAction }) {
  const tabs = tabsFor(step);
  const [activeId, setActiveId] = useState('instructions');
  const buttons = useRef({});
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  if (tabs.length === 1) return <Markdown>{step.content}</Markdown>;

  function onKeyDown(event) {
    const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    const next = tabs[(tabs.indexOf(active) + offset + tabs.length) % tabs.length];
    setActiveId(next.id);
    buttons.current[next.id]?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label="Step content" className="inline-flex gap-0.5 self-start rounded-pill bg-sunken p-1">
        {tabs.map((tab) => {
          const selected = tab.id === active.id;
          return (
            <button
              key={tab.id}
              ref={(element) => { buttons.current[tab.id] = element; }}
              type="button"
              role="tab"
              id={`tab-${step.id}-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${step.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={onKeyDown}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-pill px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
                selected ? 'bg-surface text-ink shadow-e1' : 'text-ink-2 hover:text-ink',
              )}
            >
              {tab.locked && <Lock className="size-3.5" strokeWidth={1.75} aria-hidden="true" />}
              {tab.label}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`panel-${step.id}`} aria-labelledby={`tab-${step.id}-${active.id}`}>
        <TabBody step={step} tab={active} lockedAction={lockedAction} />
      </div>
    </div>
  );
}
