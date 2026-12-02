import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import MarkdownField from './MarkdownField';
import CheckpointSummary from './CheckpointSummary';
import SaveStatus from './SaveStatus';
import { Button } from '../ui/button';
import { Segmented } from '../ui/segmented';
import { useAutosave } from '@/lib/useAutosave';
import { api } from '../../api';

const FIELDS = [
  { id: 'content', label: 'Instructions', placeholder: 'What the participant does in this sub step.' },
  { id: 'hint', label: 'Hint', placeholder: 'Optional. Always visible to participants.' },
  { id: 'solution', label: 'Solution', placeholder: 'Optional. Locked until you unlock it during the session.' },
];

function fieldOption(field, draft) {
  const filled = field.id !== 'content' && draft[field.id].trim();
  return {
    value: field.id,
    label: (
      <>
        {field.label}
        {filled && (
          <>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-ink" />
            <span className="sr-only">(filled)</span>
          </>
        )}
      </>
    ),
  };
}

// Keyed by step id in the parent: a new sub step gets a fresh draft and flushes the previous one.
// Renders two panes (editor + settings) that the parent grid places side by side.
export default function StepEditor({ step, label, onSaved, onDelete }) {
  const [draft, setDraft] = useState({
    title: step.title,
    content: step.content,
    hint: step.hint ?? '',
    solution: step.solution ?? '',
  });
  const [fieldId, setFieldId] = useState('content');
  const autosave = useAutosave(async (patch) => onSaved(await api.updateStep(step.id, patch)));
  const field = FIELDS.find((f) => f.id === fieldId);

  function edit(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === 'title' && !value.trim()) return;
    autosave.schedule({ [key]: value });
  }

  async function saveCheck(check) {
    onSaved(await api.updateStep(step.id, check));
  }

  return (
    <>
      <article className="flex min-w-0 flex-col gap-4 lg:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">{label}</p>
          <SaveStatus status={autosave.status} savedAt={autosave.savedAt} error={autosave.error} onRetry={autosave.flush} />
        </div>
        <label htmlFor="step-title" className="sr-only">Sub step title</label>
        <input
          id="step-title"
          value={draft.title}
          onChange={(e) => edit('title', e.target.value)}
          className="-mx-2 rounded-field bg-transparent px-2 py-1 text-3xl font-semibold tracking-tight text-ink outline-none transition-colors duration-150 hover:bg-hover focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-focus sm:text-4xl"
        />
        <Segmented
          label="Sub step content"
          options={FIELDS.map((option) => fieldOption(option, draft))}
          value={fieldId}
          onChange={setFieldId}
          className="self-start"
        />
        <MarkdownField
          key={field.id}
          id={`step-${field.id}`}
          label={field.label}
          value={draft[field.id]}
          placeholder={field.placeholder}
          onChange={(value) => edit(field.id, value)}
        />
      </article>
      <aside
        aria-label="Sub step settings"
        className="flex flex-col gap-5 rounded-card bg-surface p-5 ring-1 ring-line lg:sticky lg:top-20"
      >
        <CheckpointSummary step={step} onSave={saveCheck} />
        <Button variant="ghost" size="sm" className="self-start text-danger hover:bg-danger-soft" onClick={onDelete}>
          <Trash2 aria-hidden="true" />
          Delete this sub step
        </Button>
      </aside>
    </>
  );
}
