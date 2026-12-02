import { Button, ButtonNub } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function EmailStep({ email, onEmailChange, onResult }) {
  const { busy, error, run } = useAsyncAction(async () => {
    onResult(await api.lookupEmail(email.trim()));
  });

  function submit(event) {
    event.preventDefault();
    run();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="eyebrow">Sign in</p>
        <h2 className="text-[28px] leading-tight">Log in or sign up</h2>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          autoFocus
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="firstname.lastname@epitech.eu"
          aria-describedby="login-email-help"
        />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <p id="login-email-help" className="text-xs leading-relaxed text-ink-3">
          Students: use your Epitech email. First time here? We&apos;ll create your account.
        </p>
      </div>
      <Button type="submit" size="lg" disabled={busy || !email.trim()} className="justify-between pr-2 pl-6">
        {busy ? 'Checking...' : 'Continue'}
        <ButtonNub className="size-8" />
      </Button>
    </form>
  );
}
