import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, ClipboardCheck, Pencil, Settings2, Terminal } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button, buttonVariants } from '../../components/ui/button';
import PageHeader from '../../components/PageHeader';
import WorkshopBrowser from '../../components/WorkshopBrowser';
import WorkshopInfoModal from '../../components/WorkshopInfoModal';
import CheckerAdminModal from '../../components/CheckerAdminModal';
import WorkshopOutline from '../../components/editor/WorkshopOutline';
import { withSections } from '@/lib/sections';
import { cn } from '@/lib/utils';
import { api } from '../../api';

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

const TABS = [
  { id: 'content', label: 'Content' },
  { id: 'preview', label: 'Preview' },
];

function Tabs({ value, onChange, counts }) {
  return (
    <div role="tablist" aria-label="Workshop views" className="flex gap-6 border-b border-line">
      {TABS.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active}
            aria-controls={`panel-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative -mb-px flex cursor-pointer items-center gap-1.5 pb-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
              active ? 'text-ink' : 'text-ink-3 hover:text-ink',
            )}
          >
            {tab.label}
            {counts[tab.id] !== undefined && <span className="font-mono text-[11px] text-ink-3">{counts[tab.id]}</span>}
            {active && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 rounded-pill bg-inverse" />}
          </button>
        );
      })}
    </div>
  );
}

export default function WorkshopDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [workshop, setWorkshop] = useState(null);
  const [error, setError] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const [checkerOpen, setCheckerOpen] = useState(false);
  const [tab, setTab] = useState('content');

  const load = useCallback(() => api.getWorkshop(id).then(setWorkshop), [id]);

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [load]);

  async function saveInfo(data) {
    await api.updateWorkshop(id, data);
    await load();
    setInfoOpen(false);
  }

  async function deleteWorkshop() {
    await api.deleteWorkshop(id);
    navigate('/workshops');
  }

  if (error) {
    return (
      <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">
        {error} <Link to="/workshops" className="font-medium underline underline-offset-2">Back to workshops</Link>
      </p>
    );
  }
  if (!workshop) return <p className="text-sm text-ink-3">Loading...</p>;

  const { steps } = withSections(workshop);
  const checks = steps.filter((step) => step.questionType).length;
  const meta = `${plural(workshop.sections.length, 'step')} · ${plural(steps.length, 'sub step')} · ${plural(checks, 'check')} · ${plural(workshop.docPages.length, 'doc page')}${workshop.slug ? ' · ./check configured' : ''}`;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={
          <Link to="/workshops" className="inline-flex items-center gap-1 transition-colors duration-150 hover:text-ink">
            <ChevronLeft className="size-3.5" aria-hidden="true" />
            Workshops
          </Link>
        }
        title={<><span aria-hidden="true">{workshop.icon}</span> {workshop.title}</>}
        description={meta}
        actions={
          <>
            <Button variant="secondary" size="icon" aria-label="Workshop info" onClick={() => setInfoOpen(true)}>
              <Settings2 aria-hidden="true" />
            </Button>
            <Link to={`/workshops/${id}/review`} className={buttonVariants({ variant: 'secondary' })}>
              <ClipboardCheck aria-hidden="true" />
              Review answers
            </Link>
            {workshop.slug && (
              <Button variant="secondary" onClick={() => setCheckerOpen(true)}>
                <Terminal aria-hidden="true" />
                Checker
              </Button>
            )}
            <Button onClick={() => navigate(`/workshops/${id}/edit`)}>
              <Pencil aria-hidden="true" />
              Edit
            </Button>
          </>
        }
      >
        {workshop.isActive && <Badge variant="live" dot>Live now</Badge>}
      </PageHeader>
      <Tabs value={tab} onChange={setTab} counts={{ content: steps.length }} />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'content' ? (
          <WorkshopOutline workshop={workshop} steps={steps} onEdit={() => navigate(`/workshops/${id}/edit`)} />
        ) : (
          <WorkshopBrowser workshop={workshop} steps={steps} docs={workshop.docPages} meta={meta} showHeader={false} />
        )}
      </div>
      {checkerOpen && <CheckerAdminModal workshop={workshop} onClose={() => setCheckerOpen(false)} />}
      {infoOpen && (
        <WorkshopInfoModal workshop={workshop} onClose={() => setInfoOpen(false)} onSave={saveInfo} onDelete={deleteWorkshop} />
      )}
    </div>
  );
}
