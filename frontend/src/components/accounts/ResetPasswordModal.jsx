import { useState } from 'react';
import Modal from '../Modal';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { PasswordInput } from '../ui/password-input';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function ResetPasswordModal({ account, onClose }) {
  const [password, setPassword] = useState('');
  const { busy, error, run } = useAsyncAction(async () => {
    await api.resetPassword(account.id, password);
    onClose(true);
  });

  function submit(event) {
    event.preventDefault();
    run();
  }

  return (
    <Modal open onClose={() => onClose(false)} eyebrow="Manage · Accounts" title="Reset password">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-[15px] text-ink-2">
          For <strong className="font-semibold text-ink">{account.name}</strong>. They will be logged out everywhere.
        </p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="reset-password">New password</Label>
          <PasswordInput id="reset-password" autoFocus autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => onClose(false)}>Cancel</Button>
          <Button type="submit" disabled={busy || !password}>{busy ? 'Saving...' : 'Set password'}</Button>
        </div>
      </form>
    </Modal>
  );
}
