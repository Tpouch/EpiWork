import { Check, LogIn, Play } from 'lucide-react';
import SectionHeader from './SectionHeader';
import FinishedBox from './FinishedBox';
import { cn } from '@/lib/utils';
import { formatTime } from '@/lib/formatTime';

const EMPTY_TEXT = 'Nothing yet. Events show up as students work.';

function describe(event) {
  const name = event.student.name;
  if (event.type === 'joined') return { Icon: LogIn, label: `${name} joined` };
  return { Icon: Check, label: `${name} finished step ${event.step.number}`, detail: event.step.title };
}

function TimelineRow({ time, Icon, label, detail, milestone }) {
  return (
    <li className="grid grid-cols-[3rem_1.75rem_1fr] items-start gap-2">
      <time dateTime={new Date(time).toISOString()} className="pt-1.5 text-right font-mono text-xs text-ink-3 tabular-nums">
        {formatTime(time)}
      </time>
      <span
        aria-hidden="true"
        className={cn(
          'relative z-10 grid size-7 place-items-center rounded-full ring-4 ring-surface',
          milestone ? 'bg-brand text-on-brand' : 'bg-sunken text-ink-2',
        )}
      >
        <Icon className="size-3.5" strokeWidth={1.75} />
      </span>
      <p className={cn('pt-1 text-sm text-ink-2', milestone && 'font-semibold text-ink')}>
        {label}
        {detail && <span className="block text-xs text-ink-3">{detail}</span>}
      </p>
    </li>
  );
}

export default function SessionTimeline({ activity }) {
  const rows = activity.events.filter((event) => event.type === 'joined' || event.type === 'step_done');
  const feedbackByStudent = new Map(activity.feedback.map((item) => [item.studentId, item]));
  const joinedAtByStudent = new Map(
    rows.filter((event) => event.type === 'joined').map((event) => [event.student.id, event.createdAt]),
  );
  const isFinish = (event) => event.type === 'step_done' && event.step.id === activity.lastStepId;
  return (
    <section aria-label="Session timeline" className="flex flex-col gap-4">
      <SectionHeader>Timeline</SectionHeader>
      <div className="max-h-[40rem] overflow-y-auto rounded-card bg-surface ring-1 ring-line">
        {/* The line runs behind the icon column: 1.25rem padding + 3rem time + 0.5rem gap + half an icon. */}
        <ol className="relative flex flex-col gap-4 p-5 before:absolute before:top-8 before:bottom-8 before:left-[89.5px] before:w-px before:bg-line">
          {rows.map((event) =>
            isFinish(event) ? (
              <FinishedBox
                key={event.id}
                event={event}
                joinedAt={joinedAtByStudent.get(event.student.id)}
                feedback={feedbackByStudent.get(event.student.id)}
              />
            ) : (
              <TimelineRow key={event.id} time={event.createdAt} {...describe(event)} />
            ),
          )}
          <TimelineRow time={activity.launchedAt} Icon={Play} label="Session launched" milestone />
        </ol>
        {rows.length === 0 && <p className="px-5 pb-5 text-sm text-ink-3">{EMPTY_TEXT}</p>}
      </div>
    </section>
  );
}
