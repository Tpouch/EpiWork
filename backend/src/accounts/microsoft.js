const { randomBytes, createHash } = require('node:crypto');
const { normalizeEmail } = require('../sessions/joinIdentity');

const LOGIN_HOST = 'https://login.microsoftonline.com';
const SCOPE = 'openid profile email';
const PENDING_TTL_MS = 10 * 60 * 1000;
const TOKEN_REQUEST_TIMEOUT_MS = 10_000;

function readConfig(env) {
  const {
    MICROSOFT_TENANT_ID: tenantId,
    MICROSOFT_CLIENT_ID: clientId,
    MICROSOFT_CLIENT_SECRET: clientSecret,
    APP_URL: rawAppUrl,
  } = env;
  if (!tenantId || !clientId || !clientSecret || !URL.canParse(rawAppUrl)) return null;
  // Origin only, like the MCP router: an APP_URL ending in /api must not yield /api/api.
  const appUrl = new URL(rawAppUrl).origin;
  return { tenantId, clientId, clientSecret, appUrl, redirectUri: `${appUrl}/api/auth/microsoft/callback` };
}

function randomSecret() {
  return randomBytes(32).toString('base64url');
}

// In memory on purpose (single process POC): a restart only means "sign in again".
function createPendingStore({ ttlMs = PENDING_TTL_MS, now = Date.now } = {}) {
  const entries = new Map();

  // Abandoned sign-ins are never taken; drop them so the map cannot grow forever.
  // Entries share one ttl, so the map is in expiry order and the scan stops early.
  function pruneExpired() {
    for (const [state, entry] of entries) {
      if (entry.expiresAt > now()) return;
      entries.delete(state);
    }
  }

  function add({ nonce, verifier }) {
    pruneExpired();
    const state = randomSecret();
    entries.set(state, { nonce, verifier, expiresAt: now() + ttlMs });
    return state;
  }

  function take(state) {
    const entry = entries.get(state);
    if (!entry) return null;
    entries.delete(state);
    if (entry.expiresAt <= now()) return null;
    return { nonce: entry.nonce, verifier: entry.verifier };
  }

  return { add, take };
}

function codeChallenge(verifier) {
  return createHash('sha256').update(verifier).digest('base64url');
}

function endpoint(config, name) {
  return `${LOGIN_HOST}/${encodeURIComponent(config.tenantId)}/oauth2/v2.0/${name}`;
}

function authorizeUrl(config, { state, nonce, challenge }) {
  const params = new URLSearchParams({
    client_id: config.clientId,
    response_type: 'code',
    redirect_uri: config.redirectUri,
    response_mode: 'query',
    scope: SCOPE,
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return `${endpoint(config, 'authorize')}?${params}`;
}

// The signature is not checked: the id token comes straight from Microsoft's
// token endpoint over TLS, authenticated with the client secret (OIDC Core 3.1.3.7).
function decodeIdToken(idToken) {
  const payload = typeof idToken === 'string' ? idToken.split('.')[1] : undefined;
  if (!payload) throw new Error('Microsoft token response has no id token');
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
}

// Query values come from an unauthenticated request: keep one line, capped, quoted.
function logSafe(value) {
  const text = typeof value === 'string' ? value : '';
  return JSON.stringify(text.replace(/[\x00-\x1f\x7f]/g, ' ').slice(0, 200));
}

async function exchangeCode(config, { code, verifier }, fetchFn = fetch) {
  const response = await fetchFn(endpoint(config, 'token'), {
    method: 'POST',
    signal: AbortSignal.timeout(TOKEN_REQUEST_TIMEOUT_MS),
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      grant_type: 'authorization_code',
      code,
      redirect_uri: config.redirectUri,
      code_verifier: verifier,
      scope: SCOPE,
    }),
  });
  if (!response.ok) {
    // Microsoft's error and error_description hold no secrets and name the misconfiguration.
    const { error, error_description: description } = await response.json().catch(() => ({}));
    throw new Error(`Microsoft token endpoint answered ${response.status}: ${logSafe(error)} ${logSafe(description)}`);
  }
  const { id_token: idToken } = await response.json();
  return decodeIdToken(idToken);
}

function checkClaims(claims, { clientId, tenantId, nonce, now }) {
  return (
    claims?.aud === clientId &&
    claims.tid === tenantId &&
    claims.iss === `${LOGIN_HOST}/${tenantId}/v2.0` &&
    Boolean(nonce) &&
    claims.nonce === nonce &&
    typeof claims.exp === 'number' &&
    claims.exp * 1000 > now
  );
}

// Never the email claim: users and guests can change it, so it would let
// someone take over an account (nOAuth). A member's UPN must be on a domain
// the tenant verified, and a guest's UPN is their home one.
function usernameFromClaims(claims) {
  return normalizeEmail(claims.preferred_username);
}

function isFilled(value) {
  return typeof value === 'string' && value !== '';
}

function callbackFailure(query) {
  if (query.error === 'access_denied') return 'MICROSOFT_CANCELLED';
  if (query.error) return 'MICROSOFT_FAILED';
  if (!isFilled(query.code) || !isFilled(query.state)) return 'MICROSOFT_FAILED';
  return null;
}

// Parsed by hand: one cookie does not justify a cookie-parser dependency.
function readCookie(header, name) {
  if (typeof header !== 'string') return null;
  for (const part of header.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return null;
}

// The state must come back to the browser that started the sign-in, or a
// callback link finished by someone else would sign this browser in as them.
function stateMatchesCookie(cookieState, state) {
  return Boolean(cookieState) && cookieState === state;
}

module.exports = {
  PENDING_TTL_MS,
  readConfig,
  randomSecret,
  createPendingStore,
  codeChallenge,
  authorizeUrl,
  exchangeCode,
  logSafe,
  checkClaims,
  usernameFromClaims,
  callbackFailure,
  readCookie,
  stateMatchesCookie,
};
