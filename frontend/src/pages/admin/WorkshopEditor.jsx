import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, ChevronLeft, FilePlus } from 'lucide-react';
import { Button, buttonVariants } from '../../components/ui/button';
import EditorSidebar from '../../components/editor/EditorSidebar';
import StepEditor from '../../components/editor/StepEditor';
import { positionLabel, withSections } from '@/lib/sections';
import { api } from '../../api';
import EmptyState from '../../components/EmptyState';

export default function WorkshopEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [workshop, setWorkshop] = useState(null);
  const [selectedStepId, setSelectedStepId] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const data = await api.getWorkshop(id);
    setWorkshop(data);
    return data;
  }, [id]);

  useEffect(() => {
    load()
      .then((data) => setSelectedStepId(data.steps[0]?.id ?? null))
      .catch((err) => setError(err.message));
  }, [load]);

  // Every structural change reloads the workshop, so order and numbering always come from the server.
  async function change(action, pickStep) {
    setError('');
    try {
      const result = await action();
      const data = await load();
      setSelectedStepId(pickStep(result, data));
    } catch (err) {
      setError(err.message);
    }
  }

  const firstStep = (_, data) => data.steps[0]?.id ?? null;

  function replaceStep(updated) {
    setWorkshop((current) => ({ ...current, steps: current.steps.map((s) => (s.id === updated.id ? updated : s)) }));
  }

  function deleteStep(step) {
    if (!globalThis.confirm(`Delete the sub step "${step.title}"?`)) return;
    change(() => api.deleteStep(step.id), firstStep);
  }

  function deleteSection(section) {
    if (!globalThis.confirm(`Delete the step "${section.title}" and all its sub steps?`)) return;
    change(() => api.deleteSection(section.id), firstStep);
  }

  if (!workshop) {
    return error
      ? <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>
      : <p className="text-sm text-ink-3">Loading...</p>;
  }

  const { steps } = withSections(workshop);
  const selectedIndex = steps.findIndex((step) => step.id === selectedStepId);
  const selected = steps[selectedIndex];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link to={`/workshops/${id}`} aria-label="Back to the workshop" className={buttonVariants({ variant: 'secondary', size: 'icon-sm' })}>
            <ChevronLeft aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <p className="eyebrow">Editing</p>
            <h1 className="truncate text-lg font-semibold">
              <span aria-hidden="true">{workshop.icon}</span> {workshop.title}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 hidden font-mono text-xs text-ink-3 md:inline">
            {workshop.sections.length} steps · {workshop.steps.length} sub steps
          </span>
          <Link to={`/workshops/${id}/docs/edit`} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            <BookOpen aria-hidden="true" />
            Edit the docs
          </Link>
          <Button size="sm" onClick={() => navigate(`/workshops/${id}`)}>Done</Button>
        </div>
      </header>
      {error && <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)_300px] lg:items-start">
        <EditorSidebar
          sections={workshop.sections}
          steps={workshop.steps}
          selectedStepId={selectedStepId}
          onSelect={setSelectedStepId}
          onAddSubStep={(sectionId) => change(() => api.createStepInSection(sectionId), (step) => step.id)}
          onAddStep={() => change(() => api.createSection(id, 'New step'), (section) => section.steps[0].id)}
          onRenameSection={(sectionId, title) => change(() => api.updateSection(sectionId, { title }), () => selectedStepId)}
          onDeleteSection={deleteSection}
        />
        {selected ? (
          <StepEditor
            key={selected.id}
            step={selected}
            label={positionLabel(steps, selectedIndex)}
            onSaved={replaceStep}
            onDelete={() => deleteStep(selected)}
          />
        ) : (
          <EmptyState icon={FilePlus} title="No sub steps yet" text={'Use "Add a step" in the outline to create the first one.'} className="bg-transparent ring-0 border border-dashed border-line-strong py-16 lg:col-span-2" />
        )}
      </div>
    </div>
  );
}
