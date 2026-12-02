import { useState } from 'react';
import { Copy, Users } from 'lucide-react';
import { Button, ButtonNub } from './ui/button';
import { Badge } from './ui/badge';
import Logo from './Logo';

function joinedLabel(count) {
  if (count === 0) return 'Waiting for students to join...';
  return `${count} student${count === 1 ? ' has' : 's have'} joined so far`;
}

// An even code reads better on a projector as two halves ("K7Q · 2XM").
function JoinCode({ code }) {
  const half = code.length / 2;
  const splits = code.length >= 4 && code.length % 2 === 0;
  return (
    <p
      aria-label={`Join code ${code.split('').join(' ')}`}
      className="flex items-center justify-center gap-[0.15em] font-mono text-[clamp(64px,13vw,196px)] leading-none font-medium tracking-[0.08em] text-ink"
    >
      {splits ? (
        <>
          <span>{code.slice(0, half)}</span>
          <span aria-hidden="true" className="size-[0.12em] shrink-0 rounded-full bg-brand" />
          <span>{code.slice(half)}</span>
        </>
      ) : (
        code
      )}
    </p>
  );
}

export default function JoinInfo({ session, onOpenLive, onEnd }) {
  const [copyLabel, setCopyLabel] = useState('Copy join link');
  const joinUrl = `${globalThis.location.origin}/join`;

  // The clipboard API is missing on plain http pages other than localhost.
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopyLabel('Link copied');
    } catch {
      setCopyLabel('Copy failed');
    }
  }

  return (
    <section
      aria-label="Join code"
      className="dark flex min-h-[calc(100dvh-7rem)] flex-col justify-between gap-10 rounded-shell bg-canvas p-6 text-ink sm:p-10"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Logo />
        <Badge variant="live" dot>Live · {session.icon} {session.title}</Badge>
      </div>
      <div className="flex flex-col items-center gap-8 text-center">
        <p className="text-lg text-ink-2">
          Go to <span className="font-semibold text-ink break-all">{joinUrl.replace(/^https?:\/\//, '')}</span> and enter
        </p>
        <JoinCode code={session.joinCode} />
        <p
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-pill bg-surface px-4 py-2 text-sm font-medium text-ink"
        >
          <Users className="size-4 text-ink-3" strokeWidth={1.5} aria-hidden="true" />
          {joinedLabel(session.participantCount)}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="ghost" onClick={copyLink}>
          <Copy aria-hidden="true" />
          <span aria-live="polite">{copyLabel}</span>
        </Button>
        <Button variant="danger" onClick={onEnd}>End session</Button>
        <Button variant="accent" size="lg" onClick={onOpenLive} className="pr-2">
          Open cockpit
          <ButtonNub />
        </Button>
      </div>
    </section>
  );
}
