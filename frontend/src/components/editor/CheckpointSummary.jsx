import { useState } from 'react';
import { Pencil } from 'lucide-react';
import CheckpointModal from './CheckpointModal';
import { CHECK_TYPES, LESSON_TYPE } from './checkTypes';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';

const NONE = { ...LESSON_TYPE, label: 'None' };

function describe(step) {
  if (step.questionType === 'checkpoint' && !step.questionPrompt) {
    return 'The participant clicks "Submit for review" and waits for your approval.';
  }
  return step.questionPrompt;
}

function TypeRow({ type, active, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex w-full cursor-pointer items-start gap-3 rounded-field px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
        active ? 'bg-sunken ring-2 ring-inverse' : 'bg-surface ring-1 ring-line hover:bg-hover',
      )}
    >
      <type.Icon className={cn('mt-0.5 size-4 shrink-0', type.text)} strokeWidth={1.5} aria-hidden="true" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{type.label}</span>
        <span className="text-xs text-ink-3">{type.help}</span>
      </span>
    </button>
  );
}

// Settings pane of a sub step: pick a type (opens the checkpoint modal on it) or None (removes the check).
export default function CheckpointSummary({ step, onSave }) {
  const [openType, setOpenType] = useState(null);
  const [error, setError] = useState('');
  const current = step.questionType ?? null;

  async function remove() {
    setError('');
    try {
      await onSave({ questionType: null });
    } catch (err) {
      setError(err.message);
    }
  }

  async function save(check) {
    await onSave(check);
    setOpenType(null);
  }

  return (
    <section aria-labelledby="check-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="check-heading" className="text-lg font-semibold">Checkpoint</h2>
        <p className="text-sm text-ink-3">What should participants do before moving on?</p>
      </div>
      <div className="flex flex-col gap-2">
        <TypeRow type={NONE} active={!current} onClick={() => current && remove()} />
        {CHECK_TYPES.map((type) => (
          <TypeRow key={type.id} type={type} active={current === type.id} onClick={() => setOpenType(type.id)} />
        ))}
      </div>
      {current && (
        <div className="flex flex-col gap-2 rounded-field bg-sunken p-3.5">
          <p className="text-sm">{describe(step)}</p>
          {current === 'flag' && <p className="text-xs text-ink-3">Exercise id: <span className="font-mono">{step.flagExoId}</span></p>}
          {current === 'qcm' && (
            <p className="text-xs text-ink-3">
              {JSON.parse(step.questionOptions).length} choices, right answer: {step.questionAnswer}
            </p>
          )}
          <Button size="xs" variant="secondary" className="self-start" onClick={() => setOpenType(current)}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {openType && <CheckpointModal step={step} initialType={openType} onClose={() => setOpenType(null)} onSave={save} />}
    </section>
  );
}
