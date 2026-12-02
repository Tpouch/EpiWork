import { useState } from 'react';
import { Button, ButtonNub } from '../ui/button';
import { Label } from '../ui/label';
import { PasswordInput } from '../ui/password-input';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function SignupStep({ email, name, onChangeEmail }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { busy, error, run } = useAsyncAction(async () => {
    if (password !== confirm) throw new Error('Passwords do not match.');
    await api.signup(email.trim(), password);
    globalThis.location.assign('/');
  });

  function submit(event) {
    event.preventDefault();
    run();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Sign up</p>
        <h2 className="text-[28px] leading-tight">Create your account</h2>
        <p className="text-sm leading-relaxed text-ink-2">
          Hi <strong>{name}</strong>. First time here: pick a password (8+ characters).{' '}
          <button type="button" onClick={onChangeEmail} className="cursor-pointer font-medium text-ink underline underline-offset-4 hover:text-ink-2">
            Not you?
          </button>
        </p>
      </div>
      <input type="email" name="username" autoComplete="username" value={email.trim()} readOnly hidden />
      <div className="flex flex-col gap-2">
        <Label htmlFor="signup-password">Password</Label>
        <PasswordInput
          id="signup-password"
          autoComplete="new-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="signup-confirm">Confirm password</Label>
        <PasswordInput
          id="signup-confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>
      <Button type="submit" size="lg" className="justify-between pr-2 pl-6" disabled={busy || !password || !confirm}>
        {busy ? 'Creating...' : 'Create account'}
        <ButtonNub className="size-8" />
      </Button>
    </form>
  );
}
