import { Quote } from 'lucide-react';
import { StarDisplay } from './StarRating';
import { formatTime } from '@/lib/formatTime';

export default function FeedbackList({ feedback }) {
  if (feedback.length === 0) {
    return <p className="rounded-card bg-surface p-5 text-sm text-ink-3 ring-1 ring-line">No feedback yet.</p>;
  }
  return (
    <ul className="flex flex-col gap-3">
      {feedback.map((item) => (
        <li key={item.id} className="flex flex-col gap-3 rounded-card bg-surface p-5 ring-1 ring-line">
          {item.comment ? (
            <blockquote className="flex gap-2.5 text-[15px] leading-relaxed break-words">
              <Quote className="mt-1 size-4 shrink-0 text-ink-3" strokeWidth={1.5} aria-hidden="true" />
              {item.comment}
            </blockquote>
          ) : (
            <p className="text-sm text-ink-3">No comment</p>
          )}
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">{item.student.name}</span>
            <StarDisplay value={item.rating} />
            <time dateTime={new Date(item.createdAt).toISOString()} className="ml-auto font-mono text-xs text-ink-3">
              {formatTime(item.createdAt)}
            </time>
          </p>
        </li>
      ))}
    </ul>
  );
}
