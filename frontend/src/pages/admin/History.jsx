import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History as HistoryIcon } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import RunCard, { RunListHeader } from '../../components/RunCard';
import { buttonVariants } from '../../components/ui/button';
import { api } from '../../api';
import EmptyState from '../../components/EmptyState';

function EmptyHistory() {
  return (
    <EmptyState
      icon={HistoryIcon}
      title="No sessions yet"
      text="Launch a workshop from Teach."
      action={
        <Link to="/teach" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          Go to Teach
        </Link>
      }
    />
  );
}

export default function History() {
  const [runs, setRuns] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.listRuns().then(setRuns).catch((err) => setError(err.message));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Teach" title="History" description="Every time a workshop was launched, newest first." />
      {error && <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      {!runs && !error && <p className="text-sm text-ink-3">Loading...</p>}
      {runs?.length === 0 && <EmptyHistory />}
      {runs?.length > 0 && (
        <div className="md:overflow-hidden md:rounded-card md:bg-surface md:ring-1 md:ring-line">
          <RunListHeader />
          <ul className="flex flex-col gap-3 md:gap-0">
            {runs.map((run) => (
              <li key={run.id} className="md:border-t md:border-line">
                <RunCard run={run} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
