import { cn } from '@/lib/utils';

// A last checkpoint awaiting review counts as finished but not done, so a finished bar is always full.
function fillPercent(done, total, finished) {
  if (finished) return 100;
  if (total === 0) return 0;
  return Math.round((done / total) * 100);
}

export default function ProgressBar({ done, total, finished }) {
  return (
    <span className="mt-1 flex flex-col gap-2">
      <progress
        aria-label="Steps completed"
        max={100}
        value={fillPercent(done, total, finished)}
        className={cn(
          'block h-1.5 w-full appearance-none overflow-hidden rounded-pill border-0 bg-sunken',
          '[&::-webkit-progress-bar]:rounded-pill [&::-webkit-progress-bar]:bg-sunken [&::-webkit-progress-value]:rounded-pill [&::-moz-progress-bar]:rounded-pill',
          finished
            ? '[&::-moz-progress-bar]:bg-done [&::-webkit-progress-value]:bg-done'
            : '[&::-moz-progress-bar]:bg-inverse [&::-webkit-progress-value]:bg-inverse',
        )}
      />
      <span className="font-mono text-xs text-ink-3">
        {done} / {total} steps{finished && ' · Finished'}
      </span>
    </span>
  );
}
