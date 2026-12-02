import { Play } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button, ButtonNub } from './ui/button';
import { formatTime } from '@/lib/formatTime';

function studentsLabel(count) {
  return `${count} student${count === 1 ? '' : 's'}`;
}

function formatDay(date) {
  return new Date(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
}

// Time since launch, read once when the page renders.
function liveFor(launchedAt) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(launchedAt)) / 60000));
  if (minutes < 60) return `${minutes} min`;
  if (minutes >= 24 * 60) return `${Math.floor(minutes / 1440)} d ${Math.floor((minutes % 1440) / 60)} h`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

function Fact({ dot, value, label }) {
  return (
    <span className="flex items-center gap-2 text-sm text-ink-3">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${dot}`} />
      <span className="font-mono text-base font-medium text-ink">{value}</span>
      {label}
    </span>
  );
}

export default function SessionHero({ session, onLaunch, onJump }) {
  const { active, last } = session;

  if (active) {
    return (
      <section aria-label="Live session" className="dark flex flex-wrap items-center justify-between gap-6 rounded-shell bg-surface p-7 text-ink shadow-e2 sm:p-9">
        <div className="flex min-w-0 flex-col gap-4">
          <Badge variant="live" dot className="self-start">
            Live now{active.launchedAt && ` · ${liveFor(active.launchedAt)}`}
          </Badge>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            <span aria-hidden="true">{active.icon}</span> {active.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Fact dot="bg-ink" value={active.participantCount} label={active.participantCount === 1 ? 'student' : 'students'} />
            <Fact dot="bg-brand" value={active.joinCode} label="join code" />
            {active.launchedAt && <Fact dot="bg-review" value={formatTime(active.launchedAt)} label="started" />}
          </div>
        </div>
        <Button variant="accent" size="lg" className="pr-1.5" onClick={onJump}>
          Open cockpit
          <ButtonNub />
        </Button>
      </section>
    );
  }

  return (
    <section aria-label="Session" className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-surface p-6 ring-1 ring-line">
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold">No session running</p>
        <p className="text-sm text-ink-3">
          {last
            ? `Last session: ${last.title}, ${formatDay(last.launchedAt)} · ${studentsLabel(last.participantCount)}`
            : 'You haven’t run a session yet.'}
        </p>
      </div>
      <Button variant="accent" onClick={onLaunch}>
        <Play aria-hidden="true" />
        Launch a workshop
      </Button>
    </section>
  );
}
