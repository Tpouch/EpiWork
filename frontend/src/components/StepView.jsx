import StepTabs from './StepTabs';
import CheckArea from './CheckArea';
import { Card } from './ui/card';

// Reading column, then the answer dock at the end of the step.
export default function StepView({ step, label, lockedAction, ...checkProps }) {
  return (
    <article className="mx-auto flex w-full max-w-[720px] min-w-0 flex-col gap-6 pt-2 pb-10">
      <header className="flex flex-col gap-3">
        <p className="eyebrow">{label}</p>
        <h3 className="text-3xl leading-tight sm:text-4xl">{step.title}</h3>
      </header>
      <StepTabs key={step.id} step={step} lockedAction={lockedAction} />
      <Card variant="bezel" className="mt-4">
        <section aria-label="Your answer" className="flex flex-col gap-4 px-6">
          <p className="eyebrow">Your answer</p>
          <CheckArea step={step} {...checkProps} />
        </section>
      </Card>
    </article>
  );
}
