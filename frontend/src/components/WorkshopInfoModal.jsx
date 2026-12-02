import { useState } from 'react';
import Modal from './Modal';
import HoldToDeleteButton from './HoldToDeleteButton';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { cn } from '@/lib/utils';

const WORKSHOP_ICONS = ['🌿', '📘', '🐙', '🎨', '🧱', '🌐', '🐧', '🔐', '🐍', '⚙️', '🧪', '🚀', '🧠', '🐳'];

// `workshop` null means "create". The parent mounts this only while it is open.
export default function WorkshopInfoModal({ workshop, onClose, onSave, onDelete }) {
  const [icon, setIcon] = useState(workshop?.icon ?? WORKSHOP_ICONS[0]);
  const [title, setTitle] = useState(workshop?.title ?? '');
  const [description, setDescription] = useState(workshop?.description ?? '');
  const [slug, setSlug] = useState(workshop?.slug ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave({ icon: icon.trim(), title: title.trim(), description: description.trim(), ...(workshop ? { slug: slug.trim() || null } : {}) });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  async function remove() {
    setError('');
    try {
      await onDelete();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Modal open onClose={onClose} eyebrow={workshop ? 'Settings' : 'Create'} title={workshop ? 'Workshop info' : 'New workshop'} size="wide">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid grid-cols-[4.5rem_1fr] items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="workshop-icon">Icon</Label>
            <Input id="workshop-icon" value={icon} maxLength={16} onChange={(e) => setIcon(e.target.value)} className="h-14 text-center text-2xl" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="workshop-title">Name</Label>
            <Input id="workshop-title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-14" />
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Pick an icon</legend>
          <div className="flex flex-wrap gap-1.5">
            {WORKSHOP_ICONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setIcon(option)}
                aria-label={`Use ${option} as icon`}
                aria-pressed={icon === option}
                className={cn(
                  'grid size-10 cursor-pointer place-items-center rounded-chip text-xl transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-focus',
                  icon === option ? 'bg-brand-soft ring-2 ring-inverse' : 'bg-sunken hover:bg-hover',
                )}
              >
                {option}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-3">Or type any emoji in the icon box.</p>
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="workshop-description">Description</Label>
          <Textarea id="workshop-description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        {workshop && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="workshop-slug">Slug (for the flag checker)</Label>
            <Input id="workshop-slug" className="font-mono" value={slug} placeholder="git-workshop" onChange={(e) => setSlug(e.target.value)} />
            <p className="text-xs text-ink-3">
              Must match the SLUG of the student script. Changing it invalidates the codes and flags already given.
            </p>
          </div>
        )}
        {workshop && onDelete && (
          <div className="flex flex-col gap-3 rounded-field bg-danger-soft/50 p-4 ring-1 ring-inset ring-danger/25">
            <p className="text-sm text-ink-2">
              <strong className="font-semibold text-danger">Delete this workshop.</strong> Its steps, docs and the progress of every participant are removed for good.
            </p>
            <HoldToDeleteButton label="Hold for 5 seconds to delete" onConfirm={remove} />
          </div>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || !title.trim() || !icon.trim()}>
            {workshop ? 'Save' : 'Create and open the editor'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
