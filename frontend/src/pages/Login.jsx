import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { currentUser } from '../api';
import { ACCENTS } from '../lib/accent';
import AnimatedBackground from '../components/AnimatedBackground';
import Logo from '../components/Logo';
import AdminPasswordForm from '../components/auth/AdminPasswordForm';
import MicrosoftButton from '../components/auth/MicrosoftButton';

const ERROR_MESSAGES = {
  MICROSOFT_NOT_CONFIGURED: 'Microsoft sign-in is not set up yet. Ask an admin.',
  MICROSOFT_CANCELLED: 'Sign-in was cancelled.',
  MICROSOFT_STATE_INVALID: 'This sign-in attempt expired. Try again.',
  MICROSOFT_FAILED: 'Microsoft sign-in failed. Try again.',
  ADMIN_USE_PASSWORD: 'Admin accounts sign in with a password.',
  NOT_EPITECH_ACCOUNT: 'Use your Epitech Microsoft account.',
};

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
  const [params] = useSearchParams();
  const errorCode = params.get('error');
  const [adminForm, setAdminForm] = useState(errorCode === 'ADMIN_USE_PASSWORD');

  if (currentUser()) return <Navigate to="/" replace />;

  const errorMessage = errorCode && (ERROR_MESSAGES[errorCode] ?? 'Sign-in failed. Try again.');

  return (
    <div className="flex min-h-dvh flex-col gap-3 p-3 md:flex-row">
      <BrandPanel />
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[380px] flex-col gap-6">
          {errorMessage && <p role="alert" className="text-sm text-danger">{errorMessage}</p>}
          {adminForm ? (
            <AdminPasswordForm onBack={() => setAdminForm(false)} />
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <p className="eyebrow">Sign in</p>
                <h2 className="text-[28px] leading-tight">Welcome to EpiWork</h2>
              </div>
              <MicrosoftButton />
              <button type="button" onClick={() => setAdminForm(true)} className="cursor-pointer self-start text-sm font-medium text-ink underline underline-offset-4 hover:text-ink-2">
                Admin? Sign in with a password
              </button>
            </>
          )}
          <p className="flex items-center gap-2.5 rounded-field bg-sunken px-4 py-3 text-xs text-ink-2">
            <KeyRound className="size-4 shrink-0 text-ink-3" strokeWidth={1.5} aria-hidden="true" />
            Got a join code? You will enter it right after signing in.
          </p>
        </div>
      </main>
    </div>
  );
}
