import { useState } from 'react';
import ActivityCard from './ActivityCard';
import SectionHeader from './SectionHeader';
import { Badge } from './ui/badge';
import { Segmented } from './ui/segmented';

const CARD_TYPES = new Set(['help_requested', 'qcm_failed', 'flag_locked', 'checkpoint_submitted', 'step_done']);
const FILTERS = {
  All: () => true,
  Help: (event) => ['help_requested', 'qcm_failed', 'flag_locked'].includes(event.type),
  Answers: (event) => event.type === 'checkpoint_submitted' || Boolean(event.answer),
  Done: (event) => event.type === 'step_done',
};

function CardGroup({ label, events, onAction, onUnlockSolution }) {
  if (events.length === 0) return null;
  return (
    <div className="flex flex-col gap-2.5">
      <p className="eyebrow">{label}</p>
      {events.map((event) => (
        <ActivityCard key={event.id} event={event} onAction={onAction} onUnlockSolution={onUnlockSolution} />
      ))}
    </div>
  );
}

export default function ActivityFeed({ events, onAction, onUnlockSolution }) {
  const [filter, setFilter] = useState('All');
  const cardEvents = events.filter((event) => CARD_TYPES.has(event.type));
  const cards = cardEvents.filter(FILTERS[filter]);
  const openCount = events.filter((event) => event.open).length;
  const options = Object.entries(FILTERS).map(([name, matches]) => ({
    value: name,
    label: name,
    count: cardEvents.filter(matches).length,
  }));
  return (
    <section aria-label="Activity" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <SectionHeader>Activity</SectionHeader>
        {openCount > 0 && (
          <Badge variant="help" dot>
            {openCount} need{openCount === 1 ? 's' : ''} you
          </Badge>
        )}
      </div>
      <Segmented label="Filter activity" options={options} value={filter} onChange={setFilter} className="max-w-full self-start overflow-x-auto" />
      <div className="-m-1 flex max-h-[40rem] flex-col gap-5 overflow-y-auto p-1">
        <CardGroup label="Needs you" events={cards.filter((event) => event.open)} onAction={onAction} onUnlockSolution={onUnlockSolution} />
        <CardGroup label="Earlier" events={cards.filter((event) => !event.open)} onAction={onAction} onUnlockSolution={onUnlockSolution} />
        {cards.length === 0 && (
          <p className="rounded-card bg-surface p-5 text-sm text-ink-3 ring-1 ring-line">
            {filter === 'All' ? 'Nothing yet. Events show up as students work.' : 'No events match this filter.'}
          </p>
        )}
      </div>
    </section>
  );
}
