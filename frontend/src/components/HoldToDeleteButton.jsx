import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const HOLD_MS = 5000;
const HOLD_KEYS = new Set([' ', 'Enter']);

// A destructive action that needs a deliberate 5 second press instead of a confirm dialog.
export default function HoldToDeleteButton({ label, onConfirm, disabled = false }) {
  const [progress, setProgress] = useState(0);
  const frame = useRef(0);
  const startedAt = useRef(0);
  const confirming = useRef(false);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function tick(now) {
    const next = Math.min((now - startedAt.current) / HOLD_MS, 1);
    setProgress(next);
    if (next < 1) {
      frame.current = requestAnimationFrame(tick);
      return;
    }
    confirming.current = true;
    Promise.resolve(onConfirm()).finally(() => {
      confirming.current = false;
      setProgress(0);
    });
  }

  function begin() {
    if (disabled || confirming.current) return;
    startedAt.current = performance.now();
    frame.current = requestAnimationFrame(tick);
  }

  function cancel() {
    if (confirming.current) return;
    cancelAnimationFrame(frame.current);
    setProgress(0);
  }

  const secondsLeft = Math.ceil(((1 - progress) * HOLD_MS) / 1000);
  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={begin}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(event) => {
        if (HOLD_KEYS.has(event.key) && !event.repeat) {
          event.preventDefault();
          begin();
        }
      }}
      onKeyUp={(event) => {
        if (HOLD_KEYS.has(event.key)) cancel();
      }}
      className="relative h-10 w-full cursor-pointer touch-none select-none overflow-hidden rounded-pill bg-danger-soft px-4 text-sm font-medium text-danger transition-[transform,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-danger" style={{ width: `${progress * 100}%` }} />
      <span className={cn('relative flex items-center justify-center gap-2', progress > 0 && 'text-on-inverse')}>
        <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
        {progress > 0 ? `Keep holding… ${secondsLeft} s` : label}
      </span>
    </button>
  );
}
