import { cn } from '@/lib/utils';

// Three progress bars (3·4·5) drawn as an E and a staircase; the dot is the learner.
export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn('size-8', className)}>
      <rect y="2" width="24" height="8" rx="4" className="fill-current" />
      <rect y="16" width="32" height="8" rx="4" className="fill-current" />
      <rect y="30" width="40" height="8" rx="4" className="fill-current" />
      <circle cx="32" cy="6" r="4" className="fill-brand" />
    </svg>
  );
}

export default function Logo({ className }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-ink', className)}>
      <LogoMark />
      <span className="text-[22px] font-semibold tracking-[-0.04em]">epiwork</span>
    </span>
  );
}
