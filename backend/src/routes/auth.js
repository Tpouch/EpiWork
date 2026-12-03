const express = require('express');
const prisma = require('../db');
const { requireUser } = require('../middleware/auth');
const { AccountError, login, completeMicrosoftLogin, logout, findSessionByToken } = require('../accounts/accounts');
const {
  PENDING_TTL_MS,
  readConfig,
  randomSecret,
  createPendingStore,
  codeChallenge,
  authorizeUrl,
  callbackFailure,
  logSafe,
  readCookie,
  stateMatchesCookie,
} = require('../accounts/microsoft');
const { sendAccountError } = require('./sendAccountError');

const router = express.Router();
const pendingMicrosoftLogins = createPendingStore();
const STATE_COOKIE = 'epiwork_ms_state';
const SESSION_COOKIE = 'epiwork_ms_session';
const SESSION_HANDOVER_MS = 60 * 1000;

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  try {
    res.json(await login(prisma, { email, password }));
  } catch (err) {
    sendAccountError(res, err);
  }
});

router.post('/auth/logout', requireUser, async (req, res) => {
  await logout(prisma, req.sessionId);
  res.status(204).end();
});

// Relative redirects: the browser reaches /api through the app's own origin.
function redirectToLogin(res, code) {
  res.redirect(`/login?error=${code}`);
}

function microsoftCookieOptions() {
  const secure = (process.env.APP_URL ?? '').startsWith('https:');
  return { httpOnly: true, sameSite: 'lax', secure, path: '/api/auth/microsoft' };
}

router.get('/auth/microsoft', (req, res) => {
  const config = readConfig(process.env);
  if (!config) return redirectToLogin(res, 'MICROSOFT_NOT_CONFIGURED');
  const nonce = randomSecret();
  const verifier = randomSecret();
  const state = pendingMicrosoftLogins.add({ nonce, verifier });
  res.cookie(STATE_COOKIE, state, { ...microsoftCookieOptions(), maxAge: PENDING_TTL_MS });
  res.redirect(authorizeUrl(config, { state, nonce, challenge: codeChallenge(verifier) }));
});

// The token never goes in the URL: a crafted link could sign a victim in to someone else's account.
// It waits in a short-lived cookie that POST /auth/microsoft/session trades for the session.
router.get('/auth/microsoft/callback', async (req, res) => {
  // Cleared first so every exit drops it: a state is never usable twice.
  res.clearCookie(STATE_COOKIE, microsoftCookieOptions());
  const failure = callbackFailure(req.query);
  if (failure) {
    if (req.query.error) console.warn('Microsoft returned an error:', logSafe(req.query.error), logSafe(req.query.error_description));
    return redirectToLogin(res, failure);
  }
  const config = readConfig(process.env);
  if (!config) return redirectToLogin(res, 'MICROSOFT_NOT_CONFIGURED');
  const { code, state } = req.query;
  if (!stateMatchesCookie(readCookie(req.headers.cookie, STATE_COOKIE), state)) {
    return redirectToLogin(res, 'MICROSOFT_STATE_INVALID');
  }
  try {
    const { token } = await completeMicrosoftLogin(prisma, {
      config,
      pending: pendingMicrosoftLogins,
      state,
      code,
      now: Date.now(),
    });
    res.cookie(SESSION_COOKIE, token, { ...microsoftCookieOptions(), maxAge: SESSION_HANDOVER_MS });
    res.redirect('/login/callback');
  } catch (err) {
    if (err instanceof AccountError) {
      if (err.reason) console.warn('Microsoft sign-in refused:', err.reason);
      return redirectToLogin(res, err.code);
    }
    console.error('Microsoft sign-in failed:', err);
    redirectToLogin(res, 'MICROSOFT_FAILED');
  }
});

router.post('/auth/microsoft/session', async (req, res) => {
  const token = readCookie(req.headers.cookie, SESSION_COOKIE);
  res.clearCookie(SESSION_COOKIE, microsoftCookieOptions());
  const session = token ? await findSessionByToken(prisma, token) : null;
  if (!session) {
    return res.status(400).json({ error: { code: 'NO_PENDING_SIGN_IN', message: 'No sign-in in progress. Sign in again.' } });
  }
  res.json({ token, user: session.user });
});

module.exports = router;
