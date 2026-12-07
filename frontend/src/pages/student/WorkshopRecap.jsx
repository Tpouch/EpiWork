import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { ButtonNub, buttonVariants } from '../../components/ui/button';
import { cn } from '@/lib/utils';
import WorkshopBrowser from '../../components/WorkshopBrowser';
import { formatShortDate } from '@/lib/formatTime';
import { api } from '../../api';

export default function WorkshopRecap() {
  const { id } = useParams();
  const [recap, setRecap] = useState(null);
  const [docs, setDocs] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.myWorkshopRecap(id), api.workshopDocs(id)])
      .then(([nextRecap, nextDocs]) => {
        setRecap(nextRecap);
        setDocs(nextDocs);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const backLink = (
    <Link to="/my-workshops" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-ml-2 self-start pl-2')}>
      <ChevronLeft aria-hidden="true" />
      My workshops
    </Link>
  );
  if (error) {
    return (
      <div className="flex flex-col gap-3">
        {backLink}
        <p role="alert" className="text-sm text-danger">{error}</p>
      </div>
    );
  }
  if (!recap) return <p className="text-sm text-ink-3">Loading...</p>;

  const { steps } = recap;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {backLink}
        {recap.isActive && (
          <Link to={`/workshops/${recap.id}`} className={cn(buttonVariants({ variant: 'accent' }), 'pr-1.5')}>
            Rejoin live session
            <ButtonNub />
          </Link>
        )}
      </div>
      <WorkshopBrowser
        workshop={recap}
        steps={steps}
        docs={docs}
        meta={`Joined ${formatShortDate(recap.joinedAt)} · ${steps.length} step${steps.length === 1 ? '' : 's'}`}
      />
    </div>
  );
}
