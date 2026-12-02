import { FilePlus, Pencil } from 'lucide-react';
import { CHECK_TYPES, LESSON_TYPE, checkType } from './checkTypes';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { groupBySection } from '@/lib/sections';
import { formatShortDate } from '@/lib/formatTime';
import EmptyState from '../EmptyState';

function pad(number) {
  return String(number).padStart(2, '0');
}

function TypeChip({ questionType }) {
  const type = checkType(questionType);
  return (
    <Badge variant={type.tone}>
      <type.Icon strokeWidth={1.75} aria-hidden="true" />
      {type.label}
    </Badge>
  );
}

function SectionCard({ group, number }) {
  return (
    <section className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
      <h3 className="flex items-center gap-3 bg-sunken px-5 py-3 text-sm font-semibold">
        {number && <span className="font-mono text-[11px] font-normal text-ink-3">{pad(number)}</span>}
        {group.title ?? 'Sub steps outside a step'}
      </h3>
      <ol>
        {group.items.map(({ step, index }) => (
          <li key={step.id} className="flex items-center gap-3 border-t border-line px-5 py-3">
            <span className="font-mono text-[11px] text-ink-3">{pad(index + 1)}</span>
            <span className="min-w-0 flex-1 truncate text-sm">{step.title}</span>
            <TypeChip questionType={step.questionType} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function lastRun(workshop) {
  if (workshop.isActive) return 'Live now';
  return workshop.launchedAt ? formatShortDate(workshop.launchedAt) : 'Never';
}

function AtAGlance({ workshop, steps }) {
  const mix = [LESSON_TYPE, ...CHECK_TYPES]
    .map((type) => ({ ...type, count: steps.filter((step) => (step.questionType ?? null) === type.id).length }))
    .filter((type) => type.count > 0);
  const rows = [
    ['Steps', workshop.sections.length],
    ['Sub steps', steps.length],
    ['Doc pages', workshop.docPages.length],
    ['Checker', workshop.slug ?? 'Not set'],
    ['Last run', lastRun(workshop)],
  ];
  return (
    <Card variant="bezel" className="lg:sticky lg:top-6">
      <CardHeader>
        <CardTitle>At a glance</CardTitle>
        {workshop.description && <p className="text-sm text-ink-2">{workshop.description}</p>}
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <dl className="flex flex-col gap-2.5 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt className="text-ink-3">{label}</dt>
              <dd className="truncate font-mono font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {mix.length > 0 && (
          <div className="flex flex-col gap-2.5">
            <p className="eyebrow">Step mix</p>
            <div aria-hidden="true" className="flex h-1.5 gap-0.5 overflow-hidden rounded-pill">
              {mix.map((type) => <span key={type.label} className={type.bar} style={{ flexGrow: type.count }} />)}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {mix.map((type) => (
                <Badge key={type.label} variant={type.tone}>
                  <type.Icon strokeWidth={1.75} aria-hidden="true" />
                  {type.label} <span className="font-mono">{type.count}</span>
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Read-only content outline of a workshop: steps grouped by section, plus a summary card.
export default function WorkshopOutline({ workshop, steps, onEdit }) {
  const groups = groupBySection(steps);
  const sectionNumber = (key) => workshop.sections.findIndex((section) => section.id === key) + 1;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      {steps.length === 0 ? (
        <EmptyState
          icon={FilePlus}
          title="This workshop has no steps yet"
          text="Open the editor to write the first one."
          className="py-16"
          action={
            <Button onClick={onEdit}>
              <Pencil aria-hidden="true" />
              Edit
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => (
            <SectionCard key={`${group.key}-${group.items[0].index}`} group={group} number={group.key === null ? null : sectionNumber(group.key)} />
          ))}
        </div>
      )}
      <AtAGlance workshop={workshop} steps={steps} />
    </div>
  );
}
