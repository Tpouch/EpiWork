import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import Markdown from './Markdown';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

export function DocsButton({ open, onToggle }) {
  return (
    <Button variant={open ? 'default' : 'secondary'} onClick={onToggle} aria-pressed={open}>
      <BookOpen aria-hidden="true" />
      Docs
    </Button>
  );
}

// Opens on the page named like the current section; parents key it by section title to re-pick on change.
export default function DocsPanel({ pages, sectionTitle, onClose }) {
  const [pageId, setPageId] = useState(() => String((pages.find((p) => p.title === sectionTitle) ?? pages[0]).id));
  const page = pages.find((p) => String(p.id) === pageId) ?? pages[0];
  const items = Object.fromEntries(pages.map((p) => [String(p.id), p.title]));

  return (
    <aside
      aria-label="Docs"
      className="flex max-h-[calc(100dvh_-_var(--sticky-top,1rem)_-_1rem)] min-h-0 flex-1 flex-col overflow-hidden rounded-card bg-surface shadow-e1 ring-1 ring-line"
    >
      <div className="flex items-center gap-2 border-b border-line p-2.5">
        <BookOpen className="ml-1.5 size-4 shrink-0 text-ink-3" strokeWidth={1.5} aria-hidden="true" />
        <Select items={items} value={pageId} onValueChange={setPageId}>
          <SelectTrigger aria-label="Doc page" className="min-w-0 flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pages.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>{p.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {onClose && (
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close the docs">
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <h3 className="mb-4 text-xl font-semibold">{page.title}</h3>
        <Markdown className="text-[15px]">{page.content}</Markdown>
      </div>
    </aside>
  );
}
