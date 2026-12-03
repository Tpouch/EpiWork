import { useState } from 'react';
import { Button, ButtonNub } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { PasswordInput } from '../ui/password-input';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function AdminPasswordForm({ onBack }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, run } = useAsyncAction(async () => {
    await api.login(email.trim(), password);
    // Full reload so App re-reads the stored user and picks the right routes.
    globalThis.location.assign('/');
  });

  function submit(event) {
    event.preventDefault();
    run();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Admin</p>
        <h2 className="text-[28px] leading-tight">Sign in with a password</h2>
        <p className="text-sm leading-relaxed text-ink-2">Students and teachers sign in with Microsoft.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="username"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-password">Password</Label>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>
      <Button type="submit" size="lg" className="justify-between pr-2 pl-6" disabled={busy || !email.trim() || !password}>
        {busy ? 'Logging in...' : 'Log in'}
        <ButtonNub className="size-8" />
      </Button>
      <button type="button" onClick={onBack} className="cursor-pointer self-start text-sm font-medium text-ink underline underline-offset-4 hover:text-ink-2">
        Back
      </button>
    </form>
  );
}
