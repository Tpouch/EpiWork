import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import SectionHeader from '../../components/SectionHeader';
import RunStudentsTable from '../../components/RunStudentsTable';
import FeedbackList from '../../components/FeedbackList';
import { Card } from '../../components/ui/card';
import { buttonVariants } from '../../components/ui/button';
import { formatRunWindow } from '@/lib/formatTime';
import { cn } from '@/lib/utils';
import { api } from '../../api';

function StatTile({ label, value, detail }) {
  return (
    <Card variant="bezel" size="sm">
      <div className="flex flex-col gap-2 px-5">
        <p className="text-sm font-medium text-ink-2">{label}</p>
        <p className="font-mono text-4xl font-medium tracking-tight">{value}</p>
        {detail && <p className="text-xs text-ink-3">{detail}</p>}
      </div>
    </Card>
  );
}

function BackToHistory() {
  return (
    <Link to="/history" className={cn(buttonVariants({ variant: 'ghost', size: 'xs' }), 'self-start pl-2 text-ink-2')}>
      <ChevronLeft aria-hidden="true" />
      History
    </Link>
  );
}

export default function RunDetail() {
  const { runId } = useParams();
  const [run, setRun] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getRun(runId).then(setRun).catch((err) => setError(err.message));
  }, [runId]);

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <BackToHistory />
        <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
      </div>
    );
  }
  if (!run) return <p className="text-sm text-ink-3">Loading...</p>;

  const ratings = `${run.ratingCount} rating${run.ratingCount === 1 ? '' : 's'}`;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <BackToHistory />
        <PageHeader
          eyebrow="Teach · History"
          title={<>{run.workshop.icon} {run.workshop.title}</>}
          description={`${formatRunWindow(run)} · ${run.stepCount} steps`}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Students" value={run.students.length} detail="joined this session" />
        <StatTile label="Finished" value={run.finishedCount} detail={`of ${run.students.length} students`} />
        <StatTile label="Avg rating" value={run.averageRating ?? 'n/a'} detail={ratings} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <section aria-label="Students" className="flex flex-col gap-4">
          <SectionHeader>Students</SectionHeader>
          <RunStudentsTable students={run.students} />
        </section>
        <section aria-label="Feedback" className="flex flex-col gap-4">
          <SectionHeader>Feedback</SectionHeader>
          <FeedbackList feedback={run.feedback} />
        </section>
      </div>
    </div>
  );
}
