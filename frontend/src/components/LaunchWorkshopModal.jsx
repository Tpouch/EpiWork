import { useEffect, useState } from 'react';
import { Check, Info, Search } from 'lucide-react';
import { Button, ButtonNub } from './ui/button';
import { Input } from './ui/input';
import Modal from './Modal';
import { historySummary, stepsSummary } from '../lib/workshopMeta';
import { api } from '../api';
import { cn } from '@/lib/utils';

function launchLabel(launching, selected) {
  if (launching) return 'Launching...';
  return selected ? `Launch ${selected.title}` : 'Pick a workshop';
}

function WorkshopRow({ workshop, selected, onSelect }) {
  const empty = workshop.steps.length === 0;
  return (
    <button
      type="button"
      disabled={empty}
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'flex cursor-pointer items-center gap-3.5 rounded-field p-2.5 text-left transition-colors duration-150 hover:bg-hover focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-45',
        selected && 'bg-brand-soft ring-[1.5px] ring-ink hover:bg-brand-soft',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-[14px] font-mono text-sm',
          selected ? 'bg-surface text-ink' : 'bg-brand-soft text-brand-ink',
        )}
      >
        {workshop.icon || workshop.title.slice(0, 2)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{workshop.title}</span>
        <span className="truncate text-xs text-ink-3">
          {empty ? 'No steps yet' : `${stepsSummary(workshop)} · ${historySummary(workshop)}`}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'grid size-5 shrink-0 place-items-center rounded-full',
          selected ? 'bg-inverse text-on-inverse' : 'ring-1 ring-inset ring-line-strong',
        )}
      >
        {selected && <Check className="size-3" strokeWidth={2.5} />}
      </span>
    </button>
  );
}

function WorkshopPicker({ onLaunched, onCancel }) {
  const [workshops, setWorkshops] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    api.listWorkshops().then(setWorkshops).catch((err) => setError(err.message));
  }, []);

  const selected = workshops?.find((w) => w.id === selectedId);
  const visible = workshops?.filter((w) => w.title.toLowerCase().includes(query.trim().toLowerCase()));

  async function launch() {
    setLaunching(true);
    setError('');
    try {
      onLaunched(await api.launchWorkshop(selectedId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLaunching(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {workshops?.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter workshops..."
            aria-label="Filter workshops"
            className="pl-10"
          />
        </div>
      )}
      <div className="flex flex-col gap-1">
        {!workshops && !error && <p className="text-sm text-ink-3">Loading...</p>}
        {workshops?.length === 0 && <p className="text-sm text-ink-3">No workshops yet. Create one in Workshops first.</p>}
        {workshops?.length > 0 && visible.length === 0 && <p className="text-sm text-ink-3">No workshop matches this filter.</p>}
        {visible?.map((workshop) => (
          <WorkshopRow
            key={workshop.id}
            workshop={workshop}
            selected={selectedId === workshop.id}
            onSelect={() => setSelectedId(workshop.id)}
          />
        ))}
      </div>
      <p className="flex items-center gap-2 text-xs text-ink-3">
        <Info className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        Launching opens a 6-character join code. Only one workshop can be live at a time.
      </p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button onClick={launch} disabled={!selected || launching} className="max-w-full pr-1.5">
          <span className="truncate">{launchLabel(launching, selected)}</span>
          <ButtonNub />
        </Button>
      </div>
    </div>
  );
}

export default function LaunchWorkshopModal({ open, onClose, onLaunched }) {
  return (
    <Modal open={open} onClose={onClose} eyebrow="Teach" title="Launch a workshop" size="wide">
      {open && <WorkshopPicker onLaunched={onLaunched} onCancel={onClose} />}
    </Modal>
  );
}
