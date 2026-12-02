import { ChevronLeft, ChevronRight } from 'lucide-react';
import StepTabs from './StepTabs';
import { Button } from './ui/button';
import { positionLabel } from '@/lib/sections';

export default function StepReader({ steps, index, onPrevious, onNext }) {
  const step = steps[index];
  return (
    <article className="mx-auto flex w-full max-w-[720px] min-w-0 flex-col gap-6 pt-2 pb-10">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">{positionLabel(steps, index)}</p>
        <h3 className="text-3xl leading-tight sm:text-4xl">{step.title}</h3>
      </header>
      <StepTabs key={step.id} step={step} />
      <div className="mt-4 flex justify-between gap-3 border-t border-line pt-5">
        <Button variant="secondary" onClick={onPrevious} disabled={index === 0}>
          <ChevronLeft aria-hidden="true" />
          Previous
        </Button>
        <Button variant="secondary" onClick={onNext} disabled={index === steps.length - 1}>
          Next
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}
