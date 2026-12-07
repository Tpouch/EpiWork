import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import JoinCodeCard from '../../components/JoinCodeCard';
import PageHeader from '../../components/PageHeader';
import ProgressBar from '../../components/ProgressBar';
import StatTile from '../../components/StatTile';
import { Badge } from '../../components/ui/badge';
import { ButtonNub, buttonVariants } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { cn } from '@/lib/utils';
import { api, currentUser } from '../../api';

function today() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

// The list comes newest first: a live session wins, then the first unfinished workshop.
function pickContinue(workshops) {
  return workshops.find((workshop) => workshop.isActive) ?? workshops.find((workshop) => !workshop.finished);
}

function ContinueCard({ workshop }) {
  if (!workshop) {
    return (
      <Card className="justify-center gap-2 px-6 lg:col-span-2">
        <p className="eyebrow">Nothing in progress</p>
        <p className="text-sm text-ink-3">Enter a code above to start a workshop.</p>
      </Card>
    );
  }
  return (
    <Card variant="bezel" className="lg:col-span-2">
      <div className="flex flex-col gap-4 px-6">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">Continue where you left off</p>
          {workshop.isActive && <Badge variant="live" dot>Live now</Badge>}
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-xl font-semibold">{workshop.icon} {workshop.title}</h2>
          {workshop.description && <p className="line-clamp-2 text-sm text-ink-2">{workshop.description}</p>}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-48 flex-1">
            <ProgressBar done={workshop.doneCount} total={workshop.stepCount} finished={workshop.finished} />
          </div>
          <Link
            to={workshop.isActive ? `/workshops/${workshop.id}` : `/my-workshops/${workshop.id}`}
            className={cn(buttonVariants(), 'pr-1.5')}
          >
            {workshop.isActive ? 'Rejoin live' : 'Open workshop'}
            <ButtonNub />
          </Link>
        </div>
      </div>
    </Card>
  );
}

function StudentStats({ workshops }) {
  const finished = workshops.filter((workshop) => workshop.finished).length;
  const stepsDone = workshops.reduce((sum, workshop) => sum + workshop.doneCount, 0);
  return (
    <Card className="gap-1 px-6">
      <p className="eyebrow pb-1">Your progress</p>
      <div className="flex flex-col divide-y divide-line">
        <StatTile value={workshops.length} label="Workshops joined" />
        <StatTile value={finished} label="Finished" dotClassName="bg-done" />
        <StatTile value={stepsDone} label="Steps completed" dotClassName="bg-brand" />
      </div>
    </Card>
  );
}

export default function StudentHome() {
  const [workshops, setWorkshops] = useState(null);
  const [error, setError] = useState('');
  const firstName = currentUser()?.name.split(' ')[0];

  useEffect(() => {
    api.myWorkshops().then(setWorkshops).catch((err) => setError(err.message));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={today()} title={`Welcome back, ${firstName}`} />
      <JoinCodeCard />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {!workshops && !error && <p className="text-sm text-ink-3">Loading...</p>}
      {workshops && (
        <div className="grid gap-4 lg:grid-cols-3">
          <ContinueCard workshop={pickContinue(workshops)} />
          <StudentStats workshops={workshops} />
        </div>
      )}
    </div>
  );
}
