import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const SIZES = {
  default: 'left-1/2 top-1/2 w-[min(460px,calc(100vw-32px))] max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2',
  wide: 'left-1/2 top-1/2 w-[min(600px,calc(100vw-32px))] max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2',
  full: 'inset-4',
};

export default function Modal({ open, onClose, title, eyebrow, children, size = 'default' }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className={cn(
            'fixed z-50 flex rounded-[32px] bg-white/15 p-1.5 transition-[opacity,scale] duration-200 ease-out data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0',
            SIZES[size],
          )}
        >
          <div className="flex min-h-0 w-full flex-col rounded-[26px] bg-surface text-ink shadow-e3">
            <div className="flex items-start justify-between gap-4 px-7 pt-6 pb-4">
              <div className="flex flex-col gap-1.5">
                {eyebrow && <p className="eyebrow">{eyebrow}</p>}
                <Dialog.Title className="text-2xl font-semibold tracking-tight">{title}</Dialog.Title>
              </div>
              <Dialog.Close
                aria-label="Close"
                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill text-ink-2 ring-1 ring-inset ring-line-strong hover:bg-hover hover:text-ink"
              >
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-7 pb-6">{children}</div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
