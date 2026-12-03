import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

// Read once in a state initializer: StrictMode runs effects twice and the hash is cleared here.
function takeTokenFromHash() {
  const token = new URLSearchParams(globalThis.location.hash.slice(1)).get('token');
  globalThis.history.replaceState(null, '', globalThis.location.pathname);
  return token;
}

export default function LoginCallback() {
  const [token] = useState(takeTokenFromHash);
  const [failure, setFailure] = useState(token ? '' : 'No sign-in token received.');

  useEffect(() => {
    if (!token) return;
    async function finishLogin() {
      try {
        await api.loginWithToken(token);
        // Full reload so App re-reads the stored user and picks the right routes.
        globalThis.location.assign('/');
      } catch (err) {
        setFailure(err.message);
      }
    }
    finishLogin();
  }, [token]);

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
