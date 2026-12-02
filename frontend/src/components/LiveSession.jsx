import { Link } from 'react-router-dom';
import { CircleCheck, CircleHelp, Eye, Hourglass, MessageSquare, Users } from 'lucide-react';
import { Button, buttonVariants } from './ui/button';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import PageHeader from './PageHeader';
import EmptyState from './EmptyState';
import ProgressRail from './ProgressRail';
import SessionTimeline from './SessionTimeline';
import ActivityFeed from './ActivityFeed';
import { formatTime } from '@/lib/formatTime';
import { cn } from '@/lib/utils';

const HELP_TYPES = new Set(['help_requested', 'qcm_failed', 'flag_locked']);

function KpiTile({ Icon, tone, label, value, detail }) {
  return (
    <Card variant="bezel" size="sm">
      <div className="flex flex-col gap-3 px-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-ink-2">{label}</p>
          <span className={cn('grid size-8 place-items-center rounded-full', tone)} aria-hidden="true">
            <Icon className="size-4" strokeWidth={1.5} />
          </span>
        </div>
        <p className="font-mono text-4xl font-medium tracking-tight">{value}</p>
        <p className="text-xs text-ink-3">{detail}</p>
      </div>
    </Card>
  );
}

function SessionKpis({ students, events }) {
  const open = events.filter((event) => event.open);
  const needHelp = open.filter((event) => HELP_TYPES.has(event.type)).length;
  const toReview = open.filter((event) => event.type === 'checkpoint_submitted').length;
  const finished = students.filter(({ progress }) => progress.length > 0 && progress.every((row) => row.status === 'done')).length;
  const share = students.length ? Math.round((finished / students.length) * 100) : 0;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiTile Icon={Users} tone="bg-sunken text-ink-2" label="Students live" value={students.length} detail="joined this session" />
      <KpiTile Icon={CircleHelp} tone="bg-help-soft text-help" label="Need help" value={needHelp} detail="open requests" />
      <KpiTile Icon={Hourglass} tone="bg-review-soft text-review" label="To review" value={toReview} detail="checkpoints waiting" />
      <KpiTile Icon={CircleCheck} tone="bg-done-soft text-done" label="Finished" value={finished} detail={`${share}% of the class`} />
    </div>
  );
}

function ClassMap({ session, progress, onShowCode, onUnlockForAll }) {
  if (!progress) return <p className="text-sm text-ink-3">Loading...</p>;
  if (progress.students.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No students yet"
        text={`No students have joined yet. Share the code ${session.joinCode}.`}
        action={<Button variant="secondary" onClick={onShowCode}><Eye aria-hidden="true" />Show code</Button>}
      />
    );
  }
  return (
    <Card variant="bezel">
      <div className="px-5">
        <ProgressRail workshop={progress.workshop} studentsProgress={progress.students} onUnlockForAll={onUnlockForAll} />
      </div>
    </Card>
  );
}

export default function LiveSession({ session, progress, activity, error, onShowCode, onEnd, onEventAction, onUnlockSolution, onUnlockForAll }) {
  const count = session.participantCount;
  const toReview = activity?.events.filter((event) => event.open && event.type === 'checkpoint_submitted').length ?? 0;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Teach · Live session"
        title={<>{session.icon} {session.title}</>}
        description={
          <>
            Started {formatTime(session.launchedAt)} · code <span className="font-mono">{session.joinCode}</span> · {count} student{count === 1 ? '' : 's'}
          </>
        }
        actions={
          <>
            <Button variant="secondary" onClick={onShowCode}>
              <Eye aria-hidden="true" />
              Show code
            </Button>
            <Link to={`/workshops/${session.workshopId}/review`} className={buttonVariants({ variant: 'secondary' })}>
              <MessageSquare aria-hidden="true" />
              Review answers{toReview > 0 && <span className="font-mono text-xs text-ink-3">{toReview}</span>}
            </Link>
            <Button variant="danger" onClick={onEnd}>End session</Button>
          </>
        }
      >
        <Badge variant="live" dot>Live</Badge>
      </PageHeader>
      {error && <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      {progress && activity && <SessionKpis students={progress.students} events={activity.events} />}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <ClassMap session={session} progress={progress} onShowCode={onShowCode} onUnlockForAll={onUnlockForAll} />
          {activity && <SessionTimeline activity={activity} />}
        </div>
        {activity && <ActivityFeed events={activity.events} onAction={onEventAction} onUnlockSolution={onUnlockSolution} />}
      </div>
    </div>
  );
}
