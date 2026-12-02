import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft, FileText, Plus, Trash2 } from 'lucide-react';
import MarkdownField from '../../components/editor/MarkdownField';
import SaveStatus from '../../components/editor/SaveStatus';
import { Button, buttonVariants } from '../../components/ui/button';
import { useAutosave } from '@/lib/useAutosave';
import { cn } from '@/lib/utils';
import { api } from '../../api';
import EmptyState from '../../components/EmptyState';

function PageEditor({ page, onSaved, onDelete }) {
  const [draft, setDraft] = useState({ title: page.title, content: page.content });
  const autosave = useAutosave(async (patch) => onSaved(await api.updateDocPage(page.id, patch)));

  function edit(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === 'title' && !value.trim()) return;
    autosave.schedule({ [key]: value });
  }

  return (
    <article className="flex min-w-0 flex-col gap-4 lg:px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="doc-title" className="eyebrow">Page title</label>
        <SaveStatus status={autosave.status} savedAt={autosave.savedAt} error={autosave.error} onRetry={autosave.flush} />
      </div>
      <input
        id="doc-title"
        value={draft.title}
        aria-describedby="doc-title-help"
        onChange={(e) => edit('title', e.target.value)}
        className="-mx-2 rounded-field bg-transparent px-2 py-1 text-3xl font-semibold tracking-tight text-ink outline-none transition-colors duration-150 hover:bg-hover focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-focus sm:text-4xl"
      />
      <p id="doc-title-help" className="-mt-2 text-xs text-ink-3">A page named exactly like a step opens by default next to that step.</p>
      <MarkdownField id="doc-content" label="Content" value={draft.content} onChange={(value) => edit('content', value)} />
      <Button variant="ghost" size="sm" className="self-start text-danger hover:bg-danger-soft" onClick={onDelete}>
        <Trash2 aria-hidden="true" />
        Delete this page
      </Button>
    </article>
  );
}

export default function DocsEditor() {
  const { id } = useParams();
  const [workshop, setWorkshop] = useState(null);
  const [pages, setPages] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getWorkshop(id), api.workshopDocs(id)])
      .then(([nextWorkshop, docs]) => {
        setWorkshop(nextWorkshop);
        setPages(docs);
        setSelectedId(docs[0]?.id ?? null);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  async function addPage() {
    setError('');
    try {
      const page = await api.createDocPage(id, { title: 'New page', content: '' });
      setPages((current) => [...current, page]);
      setSelectedId(page.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function deletePage(page) {
    if (!globalThis.confirm(`Delete the page "${page.title}"?`)) return;
    setError('');
    try {
      await api.deleteDocPage(page.id);
      const docs = await api.workshopDocs(id);
      setPages(docs);
      setSelectedId(docs[0]?.id ?? null);
    } catch (err) {
      setError(err.message);
    }
  }

  function replacePage(updated) {
    setPages((current) => current.map((page) => (page.id === updated.id ? updated : page)));
  }

  if (!workshop) {
    return error
      ? <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
      : <p className="text-sm text-ink-3">Loading...</p>;
  }

  const selected = pages.find((page) => page.id === selectedId);
  return (
    <div className="flex flex-col gap-6">
      <header className="flex min-w-0 items-center gap-3">
        <Link to={`/workshops/${id}/edit`} aria-label="Back to the editor" className={buttonVariants({ variant: 'secondary', size: 'icon-sm' })}>
          <ChevronLeft aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <p className="eyebrow">Editing docs</p>
          <h1 className="truncate text-lg font-semibold">
            <span aria-hidden="true">{workshop.icon}</span> {workshop.title}
          </h1>
        </div>
      </header>
      {error && <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
        <nav aria-label="Doc pages" className="flex flex-col gap-0.5 rounded-card bg-surface p-3 ring-1 ring-line lg:sticky lg:top-20">
          <p className="eyebrow px-3 pt-1 pb-2">Pages</p>
          {pages.map((page) => (
            <button
              key={page.id}
              type="button"
              onClick={() => setSelectedId(page.id)}
              aria-current={page.id === selectedId ? 'page' : undefined}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2.5 rounded-field px-3 py-2 text-left text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
                page.id === selectedId ? 'bg-inverse text-on-inverse' : 'text-ink-2 hover:bg-hover hover:text-ink',
              )}
            >
              <FileText className="size-4 shrink-0 opacity-60" strokeWidth={1.5} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{page.title}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={addPage}
            className="mt-2 flex w-full cursor-pointer items-center gap-2 rounded-field border border-dashed border-line-strong px-3 py-2 text-sm text-ink-3 transition-colors duration-150 hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
            Add a page
          </button>
        </nav>
        {selected ? (
          <PageEditor key={selected.id} page={selected} onSaved={replacePage} onDelete={() => deletePage(selected)} />
        ) : (
          <EmptyState icon={FileText} title="No doc pages yet" text={'Use "Add a page" to write the first one.'} className="bg-transparent ring-0 border border-dashed border-line-strong py-16" />
        )}
      </div>
    </div>
  );
}
