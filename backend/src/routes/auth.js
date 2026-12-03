const express = require('express');
const prisma = require('../db');
const { requireUser } = require('../middleware/auth');
const { AccountError, login, completeMicrosoftLogin, logout } = require('../accounts/accounts');
const {
  PENDING_TTL_MS,
  readConfig,
  randomSecret,
  createPendingStore,
  codeChallenge,
  authorizeUrl,
  callbackFailure,
  readCookie,
  stateMatchesCookie,
} = require('../accounts/microsoft');
const { sendAccountError } = require('./sendAccountError');

const router = express.Router();
const pendingMicrosoftLogins = createPendingStore();
const STATE_COOKIE = 'epiwork_ms_state';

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

function stateCookieOptions() {
  const secure = (process.env.APP_URL ?? '').startsWith('https:');
  return { httpOnly: true, sameSite: 'lax', secure, path: '/api/auth/microsoft' };
}

router.get('/auth/microsoft', (req, res) => {
  const config = readConfig(process.env);
  if (!config) return redirectToLogin(res, 'MICROSOFT_NOT_CONFIGURED');
  const nonce = randomSecret();
  const verifier = randomSecret();
  const state = pendingMicrosoftLogins.add({ nonce, verifier });
  res.cookie(STATE_COOKIE, state, { ...stateCookieOptions(), maxAge: PENDING_TTL_MS });
  res.redirect(authorizeUrl(config, { state, nonce, challenge: codeChallenge(verifier) }));
});

// The token travels in the fragment so it never reaches a server log.
router.get('/auth/microsoft/callback', async (req, res) => {
  // Cleared first so every exit drops it: a state is never usable twice.
  res.clearCookie(STATE_COOKIE, stateCookieOptions());
  const failure = callbackFailure(req.query);
  if (failure) return redirectToLogin(res, failure);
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
    res.redirect(`/login/callback#token=${encodeURIComponent(token)}`);
  } catch (err) {
    if (err instanceof AccountError) return redirectToLogin(res, err.code);
    console.error('Microsoft sign-in failed:', err);
    redirectToLogin(res, 'MICROSOFT_FAILED');
  }
});

module.exports = router;
