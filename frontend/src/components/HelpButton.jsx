import { LifeBuoy } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

export default function HelpButton({ requested, disabled, onClick }) {
  return (
    <Button
      variant="secondary"
      onClick={onClick}
      disabled={disabled || requested}
      className={cn(
        '[&_svg]:text-help',
        requested && 'bg-help-soft text-help ring-help/30 disabled:opacity-100 data-disabled:opacity-100',
      )}
    >
      <LifeBuoy aria-hidden="true" />
      {requested ? 'Help requested' : 'Ask for help'}
    </Button>
  );
}
