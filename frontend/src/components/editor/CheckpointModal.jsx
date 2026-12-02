import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import Modal from '../Modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { CHECK_TYPES } from './checkTypes';
import { cn } from '@/lib/utils';

// Stable keys so React keeps each choice's input (focus, cursor) when another one is removed.
let lastChoiceKey = 0;
function newChoice(text = '') {
  lastChoiceKey += 1;
  return { key: lastChoiceKey, text };
}

function savedChoices(step) {
  const saved = step.questionType === 'qcm' && step.questionOptions ? JSON.parse(step.questionOptions) : [];
  return (saved.length >= 2 ? saved : ['', '']).map(newChoice);
}

function payloadFor(type, { prompt, choices, rightIndex, feedback, exoId }) {
  const cleared = { questionOptions: null, questionAnswer: null, questionFeedback: null, flagExoId: null };
  if (type === 'checkpoint') return { questionType: type, questionPrompt: prompt.trim() || null, ...cleared };
  if (type === 'question') return { questionType: type, questionPrompt: prompt.trim(), ...cleared };
  if (type === 'flag') return { questionType: type, questionPrompt: prompt.trim() || null, ...cleared, flagExoId: exoId.trim() };
  return {
    questionType: type,
    questionPrompt: prompt.trim(),
    questionOptions: choices.map((choice) => choice.text.trim()).filter(Boolean),
    questionAnswer: choices[rightIndex]?.text.trim() || null,
    questionFeedback: feedback.trim() || null,
    flagExoId: null,
  };
}

function promptLabel(type) {
  if (type === 'checkpoint') return 'What should the participant send you? (optional)';
  if (type === 'flag') return 'Instruction (optional)';
  return 'Question';
}

// initialType preselects a type (picked in the settings pane); defaults to the saved one.
export default function CheckpointModal({ step, initialType, onClose, onSave }) {
  const [type, setType] = useState(initialType ?? step.questionType ?? 'checkpoint');
  const [prompt, setPrompt] = useState(step.questionPrompt ?? '');
  const [choices, setChoices] = useState(() => savedChoices(step));
  const [rightIndex, setRightIndex] = useState(() => savedChoices(step).findIndex((choice) => choice.text === step.questionAnswer));
  const [feedback, setFeedback] = useState(step.questionFeedback ?? '');
  const [exoId, setExoId] = useState(step.flagExoId ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function setChoice(index, value) {
    setChoices(choices.map((choice, i) => (i === index ? { ...choice, text: value } : choice)));
  }

  function removeChoice(index) {
    setChoices(choices.filter((_, i) => i !== index));
    if (rightIndex === index) setRightIndex(-1);
    else if (rightIndex > index) setRightIndex(rightIndex - 1);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(payloadFor(type, { prompt, choices, rightIndex, feedback, exoId }));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={step.questionType ? 'Edit the checkpoint' : 'Add a checkpoint'} size="wide">
      <form onSubmit={save} className="flex flex-col gap-4">
        <div role="radiogroup" aria-label="Check type" className="grid gap-2 sm:grid-cols-2">
          {CHECK_TYPES.map(({ id, label, Icon, help, text }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={type === id}
              onClick={() => setType(id)}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-field p-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
                type === id ? 'bg-sunken ring-2 ring-inverse' : 'bg-surface ring-1 ring-line hover:bg-hover',
              )}
            >
              <Icon className={cn('mt-0.5 size-4 shrink-0', text)} strokeWidth={1.5} aria-hidden="true" />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs text-ink-3">{help}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="check-prompt">
            {promptLabel(type)}
          </Label>
          <Input id="check-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          {type === 'checkpoint' && <p className="text-xs text-ink-3">Leave it empty for a simple "I'm done" button.</p>}
        </div>
        {type === 'flag' && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="check-exo">Exercise id used by the checker</Label>
            <Input id="check-exo" value={exoId} placeholder="02" onChange={(e) => setExoId(e.target.value)} />
            <p className="text-xs text-ink-3">The workshop needs a slug (in its info) for the flag to be checked.</p>
          </div>
        )}
        {type === 'qcm' && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-medium">Choices (select the right answer)</legend>
            <RadioGroup value={String(rightIndex)} onValueChange={(value) => setRightIndex(Number(value))} className="flex flex-col gap-2">
              {choices.map((choice, index) => (
                <div key={choice.key} className="flex items-center gap-2">
                  <RadioGroupItem value={String(index)} aria-label={`Choice ${index + 1} is the right answer`} />
                  <Input
                    aria-label={`Choice ${index + 1}`}
                    value={choice.text}
                    onChange={(e) => setChoice(index, e.target.value)}
                    className={cn(rightIndex === index && 'bg-done-soft ring-done/40')}
                  />
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove choice ${index + 1}`}
                    disabled={choices.length <= 2}
                    onClick={() => removeChoice(index)}
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </RadioGroup>
            <Button type="button" size="xs" variant="secondary" className="self-start" onClick={() => setChoices([...choices, newChoice()])}>
              <Plus aria-hidden="true" />
              Add a choice
            </Button>
            <Label htmlFor="check-feedback" className="mt-2">Message after a wrong answer (optional)</Label>
            <Input id="check-feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          </fieldset>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save checkpoint'}</Button>
        </div>
      </form>
    </Modal>
  );
}
