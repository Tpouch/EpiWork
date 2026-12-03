import { useState } from 'react';
import Modal from '../Modal';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function NewTeacherModal({ onClose }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const { busy, error, run } = useAsyncAction(async () => {
    await api.addTeacher({ name, email });
    onClose(true);
  });

  function submit(event) {
    event.preventDefault();
    run();
  }

  return (
    <Modal open onClose={() => onClose(false)} eyebrow="Manage · Accounts" title="Add teacher">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="new-teacher-name">Name</Label>
          <Input id="new-teacher-name" autoFocus autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="new-teacher-email">Email</Label>
          <Input
            id="new-teacher-email"
            type="email"
            autoComplete="off"
            aria-describedby="new-teacher-email-help"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <p id="new-teacher-email-help" className="text-xs text-ink-3">
            Their Microsoft sign-in address, e.g. firstname.lastname@epitech.eu.
          </p>
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => onClose(false)}>Cancel</Button>
          <Button type="submit" disabled={busy || !name.trim() || !email.trim()}>
            {busy ? 'Adding...' : 'Add teacher'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
