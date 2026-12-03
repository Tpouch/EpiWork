import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function LoginCallback() {
  const [failure, setFailure] = useState('');
  // StrictMode runs the effect twice, but the backend hands the session over only once.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function finishLogin() {
      try {
        await api.finishMicrosoftLogin();
        // Full reload so App re-reads the stored user and picks the right routes.
        globalThis.location.assign('/');
      } catch (err) {
        setFailure(err.message);
      }
    }
    finishLogin();
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      {failure ? (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-sm text-danger">{failure}</p>
          <Link to="/login" className="text-sm font-medium text-ink underline underline-offset-4 hover:text-ink-2">
            Back to sign in
          </Link>
        </div>
      ) : (
        <p role="status" className="text-sm text-ink-2">Signing you in...</p>
      )}
    </main>
  );
}
