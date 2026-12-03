import { cn } from '@/lib/utils';
import { ButtonNub, buttonVariants } from '../ui/button';
import { MICROSOFT_LOGIN_URL } from '../../api';

export default function MicrosoftButton() {
  return (
    <div className="flex flex-col gap-2">
      <a href={MICROSOFT_LOGIN_URL} className={cn(buttonVariants({ size: 'lg' }), 'justify-between pr-2 pl-6')}>
        Sign in with Microsoft
        <ButtonNub className="size-8" />
      </a>
      <p className="text-xs leading-relaxed text-ink-3">Use your Epitech account</p>
    </div>
  );
}
