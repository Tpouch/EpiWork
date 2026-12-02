import { useRef } from 'react';
import Modal from './Modal';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { useResizable } from '@/lib/useResizable';

// Sticky columns sit below `--sticky-top` (a page with its own sticky bar sets it; 1rem otherwise).
const STICKY = 'sticky top-[var(--sticky-top,1rem)] max-h-[calc(100dvh_-_var(--sticky-top,1rem)_-_1rem)]';
const STICKY_MD = 'md:sticky md:top-[var(--sticky-top,1rem)] md:max-h-[calc(100dvh_-_var(--sticky-top,1rem)_-_1rem)]';

// Sidebar + main, plus the docs: a resizable sticky column on wide screens, a full-screen modal otherwise.
export default function WorkshopLayout({ sidebar, main, docsOpen, onCloseDocs, renderDocs }) {
  const containerRef = useRef(null);
  const wide = useMediaQuery('(min-width: 1024px)');
  const { width, handleProps } = useResizable({ containerRef, storageKey: 'epiwork_docs_width' });

  return (
    <>
      <div ref={containerRef} className="flex flex-col gap-6 md:flex-row md:items-start">
        <div className={`rounded-card bg-surface p-3 ring-1 ring-line md:w-64 md:shrink-0 md:overflow-y-auto ${STICKY_MD}`}>
          {sidebar}
        </div>
        <div className="min-w-0 flex-1">{main}</div>
        {docsOpen && wide && (
          <div className={`flex shrink-0 ${STICKY}`} style={{ width }}>
            <div {...handleProps} className="group mr-1.5 flex w-3 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none">
              <span className="h-12 w-1 rounded-pill bg-line-strong transition-colors duration-150 group-hover:bg-ink-3 group-focus-visible:bg-focus group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col">{renderDocs(false)}</div>
          </div>
        )}
      </div>
      <Modal open={docsOpen && !wide} onClose={onCloseDocs} title="Docs" size="full">
        {docsOpen && !wide && renderDocs(true)}
      </Modal>
    </>
  );
}
