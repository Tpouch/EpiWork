import { useState } from 'react';
import StepIndex from './StepIndex';
import StepReader from './StepReader';
import WorkshopHeader from './WorkshopHeader';
import WorkshopLayout from './WorkshopLayout';
import DocsPanel, { DocsButton } from './DocsPanel';

// showHeader={false} when the page already shows the workshop title (admin WorkshopDetail).
export default function WorkshopBrowser({ workshop, steps, docs, meta, actions = null, showHeader = true }) {
  const [current, setCurrent] = useState(0);
  const [docsOpen, setDocsOpen] = useState(false);
  const sectionTitle = steps[current]?.section?.title;
  const headerActions = (
    <div className="flex flex-wrap gap-2">
      {docs.length > 0 && <DocsButton open={docsOpen} onToggle={() => setDocsOpen(!docsOpen)} />}
      {actions}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      {showHeader ? (
        <WorkshopHeader workshop={workshop} meta={meta} action={headerActions} />
      ) : (
        <div className="flex justify-end">{headerActions}</div>
      )}
      {steps.length === 0 ? (
        <p className="py-10 text-center text-sm text-ink-3">This workshop has no steps yet.</p>
      ) : (
        <WorkshopLayout
          sidebar={<StepIndex steps={steps} current={current} onSelect={setCurrent} />}
          main={<StepReader steps={steps} index={current} onPrevious={() => setCurrent(current - 1)} onNext={() => setCurrent(current + 1)} />}
          docsOpen={docsOpen}
          onCloseDocs={() => setDocsOpen(false)}
          renderDocs={(inModal) => (
            <DocsPanel key={sectionTitle ?? 'none'} pages={docs} sectionTitle={sectionTitle} onClose={inModal ? undefined : () => setDocsOpen(false)} />
          )}
        />
      )}
    </div>
  );
}
