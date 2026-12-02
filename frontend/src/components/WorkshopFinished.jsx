import { Check, ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StarDisplay } from './StarRating';
import { Card } from './ui/card';
import { Button, ButtonNub, buttonVariants } from './ui/button';

function RecapStat({ label, children }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1 py-1">
      <span className="text-lg font-semibold">{children}</span>
      <span className="text-xs text-ink-3">{label}</span>
    </div>
  );
}

export default function WorkshopFinished({ workshopTitle, feedback, canRate, onRate, stepCount, awaitingReview }) {
  const canRateNow = !feedback && canRate;
  return (
    <Card variant="bezel" className="mx-auto mt-6 w-full max-w-[480px]">
      <div className="flex flex-col items-center gap-5 px-6 py-2 text-center sm:px-8">
        <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-brand text-on-brand">
          <Check className="size-7" strokeWidth={2} />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl leading-tight sm:text-4xl">
            Workshop <em className="font-serif font-normal italic tracking-normal">complete.</em>
          </h2>
          <p className="text-[15px] text-ink-2">You finished {workshopTitle}.</p>
        </div>
        <div className="flex w-full divide-x divide-line rounded-panel bg-sunken py-3">
          <RecapStat label={stepCount === 1 ? 'step' : 'steps'}>{stepCount}</RecapStat>
          <RecapStat label="last answer">{awaitingReview ? 'In review' : 'Done'}</RecapStat>
          <RecapStat label="your rating">{feedback ? <StarDisplay value={feedback.rating} /> : '-'}</RecapStat>
        </div>
        {feedback && <p className="text-sm text-ink-2">Thanks for your feedback.</p>}
        {canRateNow && <p className="text-sm text-ink-3">You skipped the rating.</p>}
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Link to="/my-workshops" className={buttonVariants({ variant: 'ghost' })}>
            <ChevronLeft aria-hidden="true" />
            Back to my workshops
          </Link>
          {canRateNow && (
            <Button onClick={onRate} className="pr-1.5">
              Rate this workshop
              <ButtonNub />
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
