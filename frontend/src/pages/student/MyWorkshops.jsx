import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import WorkshopCard from '../../components/WorkshopCard';
import ProgressBar from '../../components/ProgressBar';
import { buttonVariants } from '../../components/ui/button';
import { Segmented } from '../../components/ui/segmented';
import { formatShortDate } from '@/lib/formatTime';
import { api } from '../../api';
import EmptyState from '../../components/EmptyState';

const FILTERS = {
  all: () => true,
  live: (workshop) => workshop.isActive,
  progress: (workshop) => !workshop.finished,
  finished: (workshop) => workshop.finished,
};

function filterOptions(workshops) {
  const count = (key) => workshops.filter(FILTERS[key]).length;
  return [
    { value: 'all', label: 'All', count: workshops.length },
    { value: 'live', label: 'Live', count: count('live') },
    { value: 'progress', label: 'In progress', count: count('progress') },
    { value: 'finished', label: 'Finished', count: count('finished') },
  ];
}

// A live session opens straight on the steps; an ended one on its recap.
function workshopPath(workshop) {
  return workshop.isActive ? `/workshops/${workshop.id}` : `/my-workshops/${workshop.id}`;
}

function NoWorkshops() {
  return (
    <EmptyState
      icon={LayoutGrid}
      title="No workshops yet"
      text="You haven't joined a workshop yet."
      className="bg-transparent ring-0 py-16"
      action={
        <Link to="/" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>Join one with a code</Link>
      }
    />
  );
}

export default function MyWorkshops() {
  const [workshops, setWorkshops] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    api.myWorkshops().then(setWorkshops).catch((err) => setError(err.message));
  }, []);

  const shown = workshops?.filter(FILTERS[filter]) ?? [];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Student"
        title="My workshops"
        description="Every workshop you joined, newest first. Live ones open where you left off."
        actions={workshops?.length > 0 && (
          <Segmented label="Filter workshops" options={filterOptions(workshops)} value={filter} onChange={setFilter} />
        )}
      />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {!workshops && !error && <p className="text-sm text-ink-3">Loading...</p>}
      {workshops?.length === 0 && <NoWorkshops />}
      {workshops?.length > 0 && shown.length === 0 && (
        <p className="py-10 text-center text-sm text-ink-3">No workshop matches this filter.</p>
      )}
      {shown.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((workshop) => (
            <WorkshopCard
              key={workshop.id}
              workshop={{ ...workshop, ended: !workshop.isActive }}
              meta={`Joined ${formatShortDate(workshop.joinedAt)}`}
              onOpen={() => navigate(workshopPath(workshop))}
            >
              <ProgressBar done={workshop.doneCount} total={workshop.stepCount} finished={workshop.finished} />
            </WorkshopCard>
          ))}
        </div>
      )}
    </div>
  );
}
