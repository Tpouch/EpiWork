import { Check, LoaderCircle } from 'lucide-react';
import { formatTime } from '@/lib/formatTime';

const LINE = 'flex items-center gap-1.5 text-xs text-ink-3';

export default function SaveStatus({ status, savedAt, error, onRetry }) {
  if (status === 'error') {
    return (
      <p role="alert" className="text-xs text-danger">
        Not saved: {error}{' '}
        <button type="button" onClick={onRetry} className="cursor-pointer font-medium underline underline-offset-2">Retry</button>
      </p>
    );
  }
  if (status === 'saving') {
    return (
      <p className={LINE}>
        <LoaderCircle className="size-3.5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
        Saving…
      </p>
    );
  }
  if (savedAt) {
    return (
      <p className={LINE}>
        <Check className="size-3.5 text-done" strokeWidth={1.75} aria-hidden="true" />
        Saved · <span className="font-mono">{formatTime(savedAt)}</span>
      </p>
    );
  }
  return <p className={LINE}>Changes are saved automatically.</p>;
}
