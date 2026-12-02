import { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import SavedNote from './SavedNote';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

const LOCKED_INPUT = 'bg-transparent text-ink-2 ring-line hover:bg-transparent focus-visible:bg-transparent';

export default function ProfileForm({ user, onSaved }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? '');
  const [saved, setSaved] = useState(false);
  const canEditName = !user.isProtected;
  const canEditEmail = canEditName && user.role === 'admin';
  const { busy, error, run } = useAsyncAction(async () => {
    onSaved(await api.updateMe(canEditEmail ? { name, email } : { name }));
    setSaved(true);
  });

  function submit(event) {
    event.preventDefault();
    setSaved(false);
    run();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              readOnly={!canEditName}
              className={canEditName ? undefined : LOCKED_INPUT}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              readOnly={!canEditEmail}
              aria-describedby={canEditEmail ? undefined : 'profile-email-help'}
              className={canEditEmail ? undefined : LOCKED_INPUT}
            />
            {!canEditEmail && (
              <p id="profile-email-help" className="text-xs text-ink-3">
                {user.isProtected
                  ? "This is the base admin account: its name and email can't be changed, only its password."
                  : "Your Epitech email is your login and can't be changed."}
              </p>
            )}
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          {canEditName && (
            <div className="flex items-center gap-3 pt-1">
              <Button type="submit" disabled={busy || !name.trim()}>{busy ? 'Saving...' : 'Save profile'}</Button>
              {saved && <SavedNote>Saved</SavedNote>}
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
