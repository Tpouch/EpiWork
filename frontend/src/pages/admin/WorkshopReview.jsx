import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, CircleHelp } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Segmented } from '../../components/ui/segmented';
import { formatTime } from '@/lib/formatTime';
import { cn } from '@/lib/utils';
import { api } from '../../api';
import { initials } from '@/lib/initials';

const STATUS = {
  pending_review: { label: 'Awaiting review', variant: 'review', ring: 'ring-review' },
  done: { label: 'Done', variant: 'done', ring: 'ring-done' },
  available: { label: 'In progress', variant: 'neutral', ring: 'ring-ink' },
  locked: { label: 'Not started', variant: 'locked', ring: 'ring-line-strong' },
};
const FILTERS = {
  review: (row) => row.status === 'pending_review',
  help: (row) => row.helpRequested,
  all: () => true,
};


const needsAttention = (row) => FILTERS.review(row) || FILTERS.help(row);

function StepList({ steps, counts, activeId, onSelect }) {
  return (
    <nav aria-label="Steps" className="flex flex-col gap-1 rounded-card bg-surface p-3 ring-1 ring-line">
      <p className="eyebrow px-2 pt-1 pb-2">By step</p>
      {steps.map((step, index) => {
        const active = step.id === activeId;
        return (
          <button
            key={step.id}
            type="button"
            aria-current={active ? 'true' : undefined}
            onClick={() => onSelect(step.id)}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-[14px] px-3 py-2.5 text-left text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
              active ? 'bg-inverse text-on-inverse' : 'text-ink-2 hover:bg-hover hover:text-ink',
            )}
          >
            <span className="min-w-0 flex-1 truncate">{index + 1} · {step.title}</span>
            <span
              className={cn(
                'grid h-5 min-w-5 place-items-center rounded-pill px-1.5 font-mono text-[11px]',
                counts.get(step.id) ? 'bg-brand text-on-brand' : 'bg-sunken text-ink-3',
              )}
            >
              {counts.get(step.id)}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

function AnswerCard({ student, row, onApprove, onResolveHelp }) {
  const status = STATUS[row.status] ?? STATUS.locked;
  const pending = row.status === 'pending_review';
  return (
    <article className={cn('flex flex-col gap-3 rounded-card bg-surface p-5 ring-1 ring-line', pending && 'ring-[1.5px] ring-ink')}>
      <div className="flex items-center gap-3">
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-xs font-semibold ring-2', row.helpRequested ? 'ring-help' : status.ring)}>
          {initials(student.name)}
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">{student.name}</p>
        <Badge variant={status.variant}>{status.label}</Badge>
        {row.helpRequested && <Badge variant="help" dot>Needs help</Badge>}
        <time dateTime={new Date(row.updatedAt).toISOString()} className="font-mono text-xs text-ink-3">{formatTime(row.updatedAt)}</time>
      </div>
      {pending && <p className="text-[15px] leading-relaxed break-words">{row.submittedAnswer || 'confirmed'}</p>}
      {(pending || row.helpRequested) && (
        <div className="flex flex-wrap gap-2">
          {pending && <Button size="sm" onClick={onApprove}><Check aria-hidden="true" />Approve</Button>}
          {row.helpRequested && <Button size="sm" variant="secondary" onClick={onResolveHelp}><CircleHelp aria-hidden="true" />Resolve help</Button>}
        </div>
      )}
    </article>
  );
}

export default function WorkshopReview() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState('review');

  async function load() {
    setData(await api.workshopProgress(id));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!data) return <p className="text-sm text-ink-3">Loading...</p>;

  async function unlock(stepId, studentId) {
    await api.unlockStep(stepId, studentId);
    load();
  }

  async function resolveHelp(stepId, studentId) {
    await api.resolveHelp(stepId, studentId);
    load();
  }

  const rowsByStep = new Map(data.steps.map((step) => [step.id, []]));
  for (const { student, progress } of data.students) {
    for (const row of progress) rowsByStep.get(row.stepId)?.push({ student, row });
  }
  const counts = new Map([...rowsByStep].map(([stepId, rows]) => [stepId, rows.filter(({ row }) => needsAttention(row)).length]));
  const activeId = selectedId ?? data.steps.find((step) => counts.get(step.id) > 0)?.id ?? data.steps[0]?.id;
  const activeStep = data.steps.find((step) => step.id === activeId);
  const activeRows = rowsByStep.get(activeId) ?? [];
  const shown = activeRows.filter(({ row }) => FILTERS[filter](row));
  const options = [
    { value: 'review', label: 'To review', count: activeRows.filter(({ row }) => FILTERS.review(row)).length },
    { value: 'help', label: 'Needs help', count: activeRows.filter(({ row }) => FILTERS.help(row)).length },
    { value: 'all', label: 'All', count: activeRows.length },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Teach" title="Review answers" />
      {!activeStep && <p className="text-sm text-ink-3">This workshop has no steps yet.</p>}
      {activeStep && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
          <StepList steps={data.steps} counts={counts} activeId={activeId} onSelect={setSelectedId} />
          <section aria-label={`Answers for ${activeStep.title}`} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5 rounded-panel bg-sunken p-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="review" dot>
                  <span className="capitalize">{activeStep.questionType ?? 'lesson'}</span> · step {data.steps.indexOf(activeStep) + 1}
                </Badge>
                <span className="text-xs text-ink-3">{counts.get(activeId)} waiting for you</span>
              </div>
              <p className="text-base font-semibold">{activeStep.questionPrompt || activeStep.title}</p>
            </div>
            <Segmented label="Filter answers" options={options} value={filter} onChange={setFilter} className="self-start" />
            {shown.map(({ student, row }) => (
              <AnswerCard
                key={student.id}
                student={student}
                row={row}
                onApprove={() => unlock(row.stepId, student.id)}
                onResolveHelp={() => resolveHelp(row.stepId, student.id)}
              />
            ))}
            {shown.length === 0 && (
              <p className="rounded-card bg-surface p-5 text-sm text-ink-3 ring-1 ring-line">
                {data.students.length === 0 ? 'No students yet.' : 'Nothing here for this step.'}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
