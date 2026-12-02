import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { checkType } from './checkTypes';
import { cn } from '@/lib/utils';

const ADD_ROW = 'flex w-full cursor-pointer items-center gap-2 rounded-field border border-dashed border-line-strong px-3 py-2 text-sm text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-focus';

function pad(number) {
  return String(number).padStart(2, '0');
}

function SectionTitle({ section, number, onRename, onDelete }) {
  const [title, setTitle] = useState(section.title);

  function commit() {
    const next = title.trim();
    if (!next) setTitle(section.title);
    else if (next !== section.title) onRename(section.id, next);
  }

  return (
    <div className="flex items-center gap-1 pt-2 pl-3">
      <span aria-hidden="true" className="eyebrow shrink-0">{pad(number)} ·</span>
      <label htmlFor={`section-${section.id}`} className="sr-only">Step title</label>
      <input
        id={`section-${section.id}`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commit}
        className="eyebrow min-w-0 flex-1 rounded-chip bg-transparent px-1 py-1.5 outline-none transition-colors duration-150 hover:bg-hover focus-visible:bg-sunken focus-visible:text-ink focus-visible:ring-2 focus-visible:ring-focus"
      />
      <button
        type="button"
        aria-label={`Delete the step ${section.title}`}
        onClick={() => onDelete(section)}
        className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-pill text-ink-3 transition-colors duration-150 hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-focus"
      >
        <Trash2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </div>
  );
}

function SubSteps({ steps, selectedStepId, onSelect }) {
  return (
    <ol className="flex flex-col gap-0.5">
      {steps.map((step, index) => {
        const active = step.id === selectedStepId;
        const type = checkType(step.questionType);
        return (
          <li key={step.id}>
            <button
              type="button"
              onClick={() => onSelect(step.id)}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2.5 rounded-field px-3 py-2 text-left text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
                active ? 'bg-inverse text-on-inverse' : 'text-ink-2 hover:bg-hover hover:text-ink',
              )}
            >
              <span className={cn('font-mono text-[11px]', active ? 'text-on-inverse/60' : 'text-ink-3')}>{pad(index + 1)}</span>
              <span className="min-w-0 flex-1 truncate">{step.title}</span>
              {step.questionType && <span className="sr-only">({type.label})</span>}
              <type.Icon className={cn('size-4 shrink-0', active && !step.questionType ? 'text-on-inverse/60' : type.text)} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default function EditorSidebar({
  sections,
  steps,
  selectedStepId,
  onSelect,
  onAddSubStep,
  onAddStep,
  onRenameSection,
  onDeleteSection,
}) {
  const unsorted = steps.filter((step) => !step.sectionId);
  return (
    <nav
      aria-label="Steps"
      className="flex flex-col gap-1 rounded-card bg-surface p-3 ring-1 ring-line lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
    >
      {unsorted.length > 0 && <SubSteps steps={unsorted} selectedStepId={selectedStepId} onSelect={onSelect} />}
      {sections.map((section, index) => (
        <div key={section.id} className="flex flex-col gap-1">
          <SectionTitle section={section} number={index + 1} onRename={onRenameSection} onDelete={onDeleteSection} />
          <SubSteps steps={steps.filter((step) => step.sectionId === section.id)} selectedStepId={selectedStepId} onSelect={onSelect} />
          <button type="button" onClick={() => onAddSubStep(section.id)} className={cn(ADD_ROW, 'py-1.5 text-xs')}>
            <Plus className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
            Add a sub step
          </button>
        </div>
      ))}
      <button type="button" onClick={onAddStep} className={cn(ADD_ROW, 'mt-3')}>
        <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
        Add a step
      </button>
    </nav>
  );
}
