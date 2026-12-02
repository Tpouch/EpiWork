import { Check, Hourglass } from 'lucide-react';
import { Button, ButtonNub } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';

function choicesOf(step) {
  return step.questionOptions ? JSON.parse(step.questionOptions) : [];
}

function canSubmit(step, answer) {
  if (step.questionType === 'qcm') return Boolean(answer);
  if (step.questionType === 'question' || step.questionType === 'flag') return answer.trim().length > 0;
  if (step.questionType === 'checkpoint' && step.questionPrompt) return answer.trim().length > 0;
  return true;
}

function submitLabel(step, isLastStep) {
  if (step.questionType === 'qcm') return 'Check my answer';
  if (step.questionType === 'flag') return 'Check my flag';
  if (step.questionType === 'checkpoint') return isLastStep ? 'Submit and finish' : 'Submit for review';
  if (isLastStep) return 'Finish workshop';
  return step.questionType === 'question' ? 'Send and continue' : 'Mark done, next step';
}

function Question({ step, answer, onAnswerChange, readOnly }) {
  if (step.questionType === 'qcm') {
    return (
      <fieldset>
        <legend className="mb-3 text-base font-semibold">{step.questionPrompt}</legend>
        <RadioGroup value={answer} onValueChange={onAnswerChange} disabled={readOnly} className="grid gap-2 sm:grid-cols-2">
          {choicesOf(step).map((choice) => (
            <label
              key={choice}
              className="flex cursor-pointer items-center gap-3 rounded-field bg-surface px-4 py-3 text-[15px] ring-1 ring-line transition-colors duration-150 hover:bg-hover has-[[data-checked]]:bg-brand-soft has-[[data-checked]]:ring-brand-ink"
            >
              <RadioGroupItem value={choice} />
              {choice}
            </label>
          ))}
        </RadioGroup>
      </fieldset>
    );
  }
  if (step.questionType === 'flag') {
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor="step-answer" className="text-base font-semibold">{step.questionPrompt || 'Paste the flag printed by ./check'}</Label>
        <Input
          id="step-answer"
          value={answer}
          onChange={(e) => onAnswerChange(e.target.value)}
          placeholder="EPI{...}"
          autoComplete="off"
          spellCheck={false}
          disabled={readOnly}
          className="h-12 font-mono"
        />
      </div>
    );
  }
  if (!step.questionPrompt) return null;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="step-answer" className="text-base font-semibold leading-snug">{step.questionPrompt}</Label>
      <Textarea id="step-answer" value={answer} onChange={(e) => onAnswerChange(e.target.value)} rows={4} disabled={readOnly} />
    </div>
  );
}

export default function CheckArea({ step, status, answer, onAnswerChange, onSubmit, isLastStep, readOnly, feedback }) {
  if (status === 'done') {
    return (
      <p className="flex items-center gap-2.5 text-[15px] font-medium text-done">
        <span className="grid size-7 place-items-center rounded-full bg-done-soft">
          <Check className="size-4" aria-hidden="true" />
        </span>
        You completed this step.
      </p>
    );
  }
  if (status === 'pending_review') {
    return (
      <p className="flex items-center gap-2.5 rounded-field bg-review-soft px-4 py-3 text-[15px] font-medium text-review">
        <Hourglass className="size-4 shrink-0" aria-hidden="true" />
        Waiting for the host to review your answer.
      </p>
    );
  }
  return (
    <>
      <Question step={step} answer={answer} onAnswerChange={onAnswerChange} readOnly={readOnly} />
      {feedback && (
        <p role="alert" className="rounded-field bg-help-soft px-4 py-3 text-sm font-medium text-help">
          {feedback.message}
          {!feedback.locked && ' Try again.'}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-ink-3">Stuck? Ask for help: the host will come and see you.</p>
        <Button onClick={onSubmit} disabled={readOnly || !canSubmit(step, answer)} className="ml-auto pr-1.5">
          {submitLabel(step, isLastStep)}
          <ButtonNub />
        </Button>
      </div>
    </>
  );
}
