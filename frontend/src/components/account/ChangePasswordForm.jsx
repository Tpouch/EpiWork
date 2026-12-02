import { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Label } from '../ui/label';
import { PasswordInput } from '../ui/password-input';
import SavedNote from './SavedNote';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAsyncAction(async () => {
    if (next !== confirm) throw new Error('New passwords do not match.');
    await api.changePassword(current, next);
    setCurrent('');
    setNext('');
    setConfirm('');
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
        <CardTitle className="text-lg">Change password</CardTitle>
        <CardDescription>8+ characters. Your other devices will be logged out.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="current-password">Current password</Label>
            <PasswordInput id="current-password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-password">New password</Label>
            <PasswordInput id="new-password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <PasswordInput id="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex items-center gap-3 pt-1">
            <Button type="submit" disabled={busy || !current || !next || !confirm}>
              {busy ? 'Updating...' : 'Update password'}
            </Button>
            {saved && <SavedNote>Password updated</SavedNote>}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
