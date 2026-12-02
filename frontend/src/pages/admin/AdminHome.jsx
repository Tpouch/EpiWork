import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import PriorityFeed from '../../components/PriorityFeed';
import SessionHero from '../../components/SessionHero';
import LaunchWorkshopModal from '../../components/LaunchWorkshopModal';
import { WorkshopMonogram } from '../../components/WorkshopCard';
import { Card } from '../../components/ui/card';
import { buttonVariants } from '../../components/ui/button';
import { stepsSummary, historySummary } from '../../lib/workshopMeta';
import { api, currentUser } from '../../api';

const STRIP_SIZE = 3;

function today() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function YourWorkshops({ workshops }) {
  return (
    <Card variant="bezel" className="lg:sticky lg:top-6">
      <div className="flex items-center justify-between gap-3 px-6">
        <h2 className="text-lg font-semibold">Your workshops</h2>
        <Link to="/workshops" className={buttonVariants({ variant: 'ghost', size: 'xs' })}>
          See all
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      {workshops.length === 0 ? (
        <p className="px-6 text-sm text-ink-3">
          No workshops yet. <Link to="/workshops" className="font-medium text-ink underline underline-offset-2">Create your first one</Link>.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line px-3">
          {workshops.slice(0, STRIP_SIZE).map((workshop) => (
            <li key={workshop.id}>
              <Link
                to={`/workshops/${workshop.id}`}
                className="flex items-center gap-3 rounded-field px-3 py-3 transition-colors duration-150 hover:bg-hover focus-visible:outline-2 focus-visible:outline-focus"
              >
                <WorkshopMonogram workshop={workshop} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{workshop.title}</span>
                  <span className="block truncate text-xs text-ink-3">{stepsSummary(workshop)} · {historySummary(workshop)}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-ink-3" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function AdminHome() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);
  const navigate = useNavigate();
  const firstName = currentUser()?.name.split(' ')[0];

  useEffect(() => {
    Promise.all([api.session(), api.listWorkshops(), api.adminFeed()])
      .then(([session, workshops, feed]) => setData({ session, workshops, feed }))
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>;
  if (!data) return <p className="text-sm text-ink-3">Loading...</p>;

  const { session, workshops, feed } = data;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow={today()} title={`${greeting()}, ${firstName}`} />
      <SessionHero session={session} onLaunch={() => setPicking(true)} onJump={() => navigate('/teach')} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <section aria-labelledby="needs-you" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="needs-you" className="text-xl font-semibold">Needs you</h2>
            {session.active && (
              <Link to="/teach" className={buttonVariants({ variant: 'ghost', size: 'xs' })}>
                <ArrowRight aria-hidden="true" />
                Open cockpit
              </Link>
            )}
          </div>
          <PriorityFeed items={feed} />
        </section>
        <YourWorkshops workshops={workshops} />
      </div>
      <LaunchWorkshopModal
        open={picking}
        onClose={() => setPicking(false)}
        onLaunched={() => navigate('/teach', { state: { justLaunched: true } })}
      />
    </div>
  );
}
