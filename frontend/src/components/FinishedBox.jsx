import { Flag } from 'lucide-react';
import { StarDisplay } from './StarRating';
import { formatTime } from '@/lib/formatTime';

function minutesBetween(from, to) {
  return Math.max(1, Math.round((new Date(to) - new Date(from)) / 60000));
}

export default function FinishedBox({ event, joinedAt, feedback }) {
  return (
    <li className="grid grid-cols-[3rem_1.75rem_1fr] items-start gap-2">
      <time dateTime={new Date(event.createdAt).toISOString()} className="pt-1.5 text-right font-mono text-xs text-ink-3 tabular-nums">
        {formatTime(event.createdAt)}
      </time>
      <span
        aria-hidden="true"
        className="relative z-10 grid size-7 place-items-center rounded-full bg-done text-on-inverse ring-4 ring-surface"
      >
        <Flag className="size-3.5" strokeWidth={1.75} />
      </span>
      <div className="rounded-panel bg-done-soft p-3.5">
        <p className="text-sm font-semibold">{event.student.name} finished the workshop</p>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
          {feedback ? (
            <>
              <span className="text-done"><StarDisplay value={feedback.rating} /></span>
              <span className="font-mono">{feedback.rating}/5</span>
            </>
          ) : (
            'No rating yet'
          )}
          {joinedAt && <span>· {minutesBetween(joinedAt, event.createdAt)} min</span>}
        </p>
        {feedback?.comment && (
          <blockquote className="mt-2.5 rounded-field bg-surface px-3 py-2 text-sm break-words text-ink">
            {feedback.comment}
          </blockquote>
        )}
      </div>
    </li>
  );
}
