import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from './ui/badge';
import { Button, ButtonNub } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { api } from '../api';
import { useAsyncAction } from '../lib/useAsyncAction';

function ConfirmJoin({ workshop, busy, onCancel, onJoin }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Join {workshop.icon} {workshop.title}?
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="accent" size="lg" onClick={onJoin} disabled={busy} className="pr-2">
          {busy ? 'Joining...' : 'Join workshop'}
          <ButtonNub className="size-8" />
        </Button>
        <Button variant="secondary" size="lg" onClick={onCancel}>Use another code</Button>
      </div>
    </div>
  );
}

// Dark hero card: the `dark` class flips the theme tokens for this subtree only.
export default function JoinCodeCard() {
  const [code, setCode] = useState('');
  const [workshop, setWorkshop] = useState(null);
  const navigate = useNavigate();
  const check = useAsyncAction(async () => setWorkshop(await api.checkJoinCode(code.trim())));
  const join = useAsyncAction(async () => {
    const { workshopId } = await api.join(code.trim());
    navigate(`/workshops/${workshopId}`);
  });

  function submit(event) {
    event.preventDefault();
    check.run();
  }

  return (
    <Card variant="bezel" className="dark">
      <CardContent className="flex flex-col gap-5 sm:px-8 sm:py-2">
        <Badge variant="live" dot>Join a live workshop</Badge>
        {workshop ? (
          <ConfirmJoin workshop={workshop} busy={join.busy} onCancel={() => setWorkshop(null)} onJoin={() => join.run()} />
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Label htmlFor="join-code" className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
              Got a code from your host?
            </Label>
            <div className="flex flex-wrap items-center gap-3">
              <Input
                id="join-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="7F3K9Q"
                aria-describedby="join-code-help"
                className="h-14 w-full max-w-[300px] font-mono text-2xl uppercase tracking-[0.4em] placeholder:text-ink-3/50"
              />
              <Button type="submit" variant="accent" size="lg" disabled={check.busy || !code.trim()} className="h-14 pr-2.5">
                {check.busy ? 'Checking...' : 'Continue'}
                <ButtonNub className="size-9" />
              </Button>
            </div>
            <p id="join-code-help" className="text-xs text-ink-3">Codes are 6 characters, letters and digits.</p>
          </form>
        )}
        {(check.error || join.error) && (
          <p role="alert" className="text-sm text-danger">{check.error || join.error}</p>
        )}
      </CardContent>
    </Card>
  );
}
