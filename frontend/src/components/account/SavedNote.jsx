import { Check } from 'lucide-react';

export default function SavedNote({ children }) {
  return (
    <output className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-done">
      <Check className="size-4" strokeWidth={1.75} aria-hidden="true" />
      {children}
    </output>
  );
}
