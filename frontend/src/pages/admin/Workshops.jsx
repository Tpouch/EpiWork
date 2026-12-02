import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Pencil, Plus, Radio } from 'lucide-react';
import { Button } from '../../components/ui/button';
import PageHeader from '../../components/PageHeader';
import WorkshopCard from '../../components/WorkshopCard';
import WorkshopInfoModal from '../../components/WorkshopInfoModal';
import { stepsSummary } from '../../lib/workshopMeta';
import { api } from '../../api';
import EmptyState from '../../components/EmptyState';

function CardAction({ workshop, navigate }) {
  if (workshop.isActive) {
    return (
      <Button size="xs" variant="secondary" onClick={() => navigate('/teach')}>
        <Radio aria-hidden="true" />
        Open cockpit
      </Button>
    );
  }
  return (
    <Button size="xs" variant="secondary" onClick={() => navigate(`/workshops/${workshop.id}/edit`)} aria-label={`Edit ${workshop.title}`}>
      <Pencil aria-hidden="true" />
      Edit
    </Button>
  );
}

export default function Workshops() {
  const [workshops, setWorkshops] = useState(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api.listWorkshops().then(setWorkshops).catch((err) => setError(err.message));
  }, []);

  async function createWorkshop(data) {
    const workshop = await api.createWorkshop(data);
    navigate(`/workshops/${workshop.id}/edit`);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Create"
        title="Workshops"
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" />
            New workshop
          </Button>
        }
      />
      {error && <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      {!workshops && !error && <p className="text-sm text-ink-3">Loading...</p>}
      {workshops?.length === 0 && (
        <EmptyState
          icon={LayoutGrid}
          title="No workshops yet"
          text="Create the first one and write its steps in the editor."
          className="py-16"
          action={
            <Button onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" />
              New workshop
            </Button>
          }
        />
      )}
      {workshops?.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {workshops.map((workshop) => (
            <WorkshopCard
              key={workshop.id}
              workshop={workshop}
              meta={stepsSummary(workshop)}
              onOpen={() => navigate(`/workshops/${workshop.id}`)}
              action={<CardAction workshop={workshop} navigate={navigate} />}
            />
          ))}
        </div>
      )}
      {creating && <WorkshopInfoModal workshop={null} onClose={() => setCreating(false)} onSave={createWorkshop} />}
    </div>
  );
}
