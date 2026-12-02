import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Play, Radio } from 'lucide-react';
import { Button } from '../../components/ui/button';
import PageHeader from '../../components/PageHeader';
import EmptyState from '../../components/EmptyState';
import LaunchWorkshopModal from '../../components/LaunchWorkshopModal';
import JoinInfo from '../../components/JoinInfo';
import LiveSession from '../../components/LiveSession';
import { api } from '../../api';

const REFRESH_MS = 4000;
const END_CONFIRMATION = 'End this session? Students will no longer be able to join with this code.';

export default function Teach() {
  const location = useLocation();
  const [session, setSession] = useState(undefined);
  const [progress, setProgress] = useState(null);
  const [activity, setActivity] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState(location.state?.justLaunched ? 'join' : 'live');
  const [picking, setPicking] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const overview = await api.session();
      setSession(overview.active);
      if (overview.active) {
        const [nextProgress, nextActivity] = await Promise.all([api.sessionProgress(), api.sessionEvents()]);
        setProgress(nextProgress);
        setActivity(nextActivity);
      } else {
        setProgress(null);
        setActivity(null);
      }
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  function handleLaunched(launched) {
    setPicking(false);
    setSession(launched);
    setView('join');
    refresh();
  }

  async function endSession() {
    if (!globalThis.confirm(END_CONFIRMATION)) return;
    try {
      await api.endWorkshop(session.workshopId);
      setView('live');
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  const RESOLVERS = {
    help_requested: api.resolveHelp,
    checkpoint_submitted: api.unlockStep,
    qcm_failed: api.resolveQcm,
    flag_locked: api.resolveFlag,
  };

  // Errors propagate to the card, which shows the backend message.
  async function handleEventAction(event) {
    await RESOLVERS[event.type](event.step.id, event.student.id);
    await refresh();
  }

  async function handleUnlockForAll(step) {
    try {
      await api.unlockSolutionForAll(step.id);
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUnlockSolution(event) {
    await api.unlockSolution(event.step.id, event.student.id);
    await refresh();
  }

  if (session === undefined) {
    return error ? <p role="alert" className="text-sm text-danger">{error}</p> : <p className="text-sm text-ink-3">Loading...</p>;
  }

  if (!session) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader eyebrow="Teach" title="Live session" />
        <EmptyState
          icon={Radio}
          title="No workshop is live"
          text="Launch a workshop to open it up for students and get a join code to share."
          action={
            <Button variant="accent" className="mt-2" onClick={() => setPicking(true)}>
              <Play aria-hidden="true" />
              Launch workshop
            </Button>
          }
        />
        {error && <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
        <LaunchWorkshopModal open={picking} onClose={() => setPicking(false)} onLaunched={handleLaunched} />
      </div>
    );
  }

  if (view === 'join') {
    return <JoinInfo session={session} onOpenLive={() => setView('live')} onEnd={endSession} />;
  }

  return (
    <LiveSession
      session={session}
      progress={progress}
      activity={activity}
      error={error}
      onShowCode={() => setView('join')}
      onEnd={endSession}
      onEventAction={handleEventAction}
      onUnlockSolution={handleUnlockSolution}
      onUnlockForAll={handleUnlockForAll}
    />
  );
}
