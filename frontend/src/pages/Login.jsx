import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { currentUser } from '../api';
import { ACCENTS } from '../lib/accent';
import AnimatedBackground from '../components/AnimatedBackground';
import Logo from '../components/Logo';
import EmailStep from '../components/auth/EmailStep';
import PasswordStep from '../components/auth/PasswordStep';
import SignupStep from '../components/auth/SignupStep';

function BrandPanel() {
  return (
    <aside className="dark relative isolate flex flex-col justify-between gap-10 overflow-hidden rounded-shell bg-canvas p-8 text-ink md:w-[45%] md:p-12">
      <AnimatedBackground accentHex={ACCENTS[0].hex} alwaysDark className="absolute inset-0 -z-10" />
      <Logo />
      <h1 className="text-5xl leading-[1.02] font-semibold tracking-[-0.035em] lg:text-6xl">
        Live workshops.
        <br />
        Step by step.
        <br />
        Nobody left <em className="font-serif font-normal italic tracking-normal text-brand">behind.</em>
      </h1>
      <p className="max-w-sm text-sm text-ink-3">
        Follow the host&apos;s workshop at your own pace, check your answers as you go, and ask for help when you are stuck.
      </p>
    </aside>
  );
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [lookup, setLookup] = useState(null);

  if (currentUser()) return <Navigate to="/" replace />;

  function changeEmail() {
    setLookup(null);
  }

  return (
    <div className="flex min-h-dvh flex-col gap-3 p-3 md:flex-row">
      <BrandPanel />
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[380px] flex-col gap-6">
          {!lookup && <EmailStep email={email} onEmailChange={setEmail} onResult={setLookup} />}
          {lookup?.next === 'login' && <PasswordStep email={email} onChangeEmail={changeEmail} />}
          {lookup?.next === 'signup' && <SignupStep email={email} name={lookup.name} onChangeEmail={changeEmail} />}
          <p className="flex items-center gap-2.5 rounded-field bg-sunken px-4 py-3 text-xs text-ink-2">
            <KeyRound className="size-4 shrink-0 text-ink-3" strokeWidth={1.5} aria-hidden="true" />
            Got a join code? You will enter it right after signing in.
          </p>
        </div>
      </main>
    </div>
  );
}
