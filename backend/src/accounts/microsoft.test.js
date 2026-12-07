const {
  readConfig,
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
} = require('./microsoft');

const ENV = {
  MICROSOFT_TENANT_ID: 'tenant-1',
  MICROSOFT_CLIENT_ID: 'client-1',
  MICROSOFT_CLIENT_SECRET: 'secret-1',
  APP_URL: 'https://epiwork.example.com/',
};
const CONFIG = readConfig(ENV);

function idTokenFor(claims) {
  return `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
}

function stubFetch(status, body) {
  return jest.fn(async () => ({ ok: status >= 200 && status < 300, status, json: async () => body }));
}

describe('readConfig', () => {
  test('returns null when one variable is missing', () => {
    expect(readConfig({ ...ENV, MICROSOFT_CLIENT_SECRET: '' })).toBeNull();
    expect(readConfig({ ...ENV, APP_URL: undefined })).toBeNull();
  });

  test('builds the redirect URI from APP_URL with a trailing slash', () => {
    expect(CONFIG).toEqual({
      tenantId: 'tenant-1',
      clientId: 'client-1',
      clientSecret: 'secret-1',
      appUrl: 'https://epiwork.example.com',
      redirectUri: 'https://epiwork.example.com/api/auth/microsoft/callback',
    });
  });

  test('keeps only the origin of APP_URL when it carries a path', () => {
    const config = readConfig({ ...ENV, APP_URL: 'https://epiwork.example.com/api' });
    expect(config.redirectUri).toBe('https://epiwork.example.com/api/auth/microsoft/callback');
  });
});

describe('createPendingStore', () => {
  test('take returns the entry once, then null', () => {
    const pending = createPendingStore();
    const state = pending.add({ nonce: 'n', verifier: 'v' });
    expect(pending.take(state)).toEqual({ nonce: 'n', verifier: 'v' });
    expect(pending.take(state)).toBeNull();
  });

  test('take returns null for an unknown state', () => {
    expect(createPendingStore().take('unknown')).toBeNull();
  });

  test('take returns null once ttlMs has passed', () => {
    let time = 1000;
    const pending = createPendingStore({ ttlMs: 500, now: () => time });
    const state = pending.add({ nonce: 'n', verifier: 'v' });
    time = 1500;
    expect(pending.take(state)).toBeNull();
  });

  test('add returns a different url-safe state each time', () => {
    const pending = createPendingStore();
    const first = pending.add({ nonce: 'n', verifier: 'v' });
    const second = pending.add({ nonce: 'n', verifier: 'v' });
    expect(first).toMatch(/^[\w-]{43}$/);
    expect(first).not.toBe(second);
  });
});

describe('codeChallenge', () => {
  test('matches the RFC 7636 example', () => {
    expect(codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});

describe('authorizeUrl', () => {
  const url = new URL(authorizeUrl(CONFIG, { state: 's1', nonce: 'n1', challenge: 'c1' }));

  test('targets the tenant authorize endpoint', () => {
    expect(`${url.origin}${url.pathname}`).toBe('https://login.microsoftonline.com/tenant-1/oauth2/v2.0/authorize');
  });

  test('asks for an account choice and an S256 code challenge', () => {
    expect(url.searchParams.get('prompt')).toBe('select_account');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe('c1');
  });

  test('carries the client, redirect, scope, state and nonce', () => {
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: 'client-1',
      response_type: 'code',
      response_mode: 'query',
      redirect_uri: 'https://epiwork.example.com/api/auth/microsoft/callback',
      scope: 'openid profile email',
      state: 's1',
      nonce: 'n1',
    });
  });
});

describe('exchangeCode', () => {
  test('posts the code with the verifier and returns the id token claims', async () => {
    const fetchFn = stubFetch(200, { id_token: idTokenFor({ aud: 'client-1', name: 'Léa Martin' }) });
    const claims = await exchangeCode(CONFIG, { code: 'code-1', verifier: 'verifier-1' }, fetchFn);
    expect(claims).toEqual({ aud: 'client-1', name: 'Léa Martin' });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://login.microsoftonline.com/tenant-1/oauth2/v2.0/token');
    expect(init.method).toBe('POST');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(Object.fromEntries(new URLSearchParams(init.body))).toEqual({
      client_id: 'client-1',
      client_secret: 'secret-1',
      grant_type: 'authorization_code',
      code: 'code-1',
      redirect_uri: 'https://epiwork.example.com/api/auth/microsoft/callback',
      code_verifier: 'verifier-1',
      scope: 'openid profile email',
    });
  });

  test('throws on a 400 response with Microsoft error and description', async () => {
    const fetchFn = stubFetch(400, { error: 'invalid_client', error_description: 'AADSTS7000215: Invalid client secret' });
    await expect(exchangeCode(CONFIG, { code: 'bad', verifier: 'v' }, fetchFn)).rejects.toThrow(
      'Microsoft token endpoint answered 400: "invalid_client" "AADSTS7000215: Invalid client secret"',
    );
  });

  test('still throws with the status when the error body is not JSON', async () => {
    const fetchFn = jest.fn(async () => ({ ok: false, status: 502, json: async () => { throw new SyntaxError('bad'); } }));
    await expect(exchangeCode(CONFIG, { code: 'bad', verifier: 'v' }, fetchFn)).rejects.toThrow(
      'Microsoft token endpoint answered 502: "" ""',
    );
  });

  test('throws when the response has no id token', async () => {
    await expect(exchangeCode(CONFIG, { code: 'c', verifier: 'v' }, stubFetch(200, {}))).rejects.toThrow();
  });
});

describe('logSafe', () => {
  test('replaces newlines and control characters and quotes the value', () => {
    expect(logSafe('a\nfake log line\r\u0000')).toBe('"a fake log line  "');
  });

  test('caps the length at 200 characters', () => {
    expect(JSON.parse(logSafe('x'.repeat(500)))).toHaveLength(200);
  });

  test('turns non-strings such as arrays into an empty string', () => {
    expect(logSafe(['a', 'b'])).toBe('""');
    expect(logSafe(undefined)).toBe('""');
  });
});

describe('checkClaims', () => {
  const now = 1_000_000_000_000;
  const valid = {
    aud: 'client-1',
    tid: 'tenant-1',
    iss: 'https://login.microsoftonline.com/tenant-1/v2.0',
    nonce: 'n1',
    exp: now / 1000 + 60,
  };
  const expected = { clientId: 'client-1', tenantId: 'tenant-1', nonce: 'n1', now };

  test('accepts valid claims', () => {
    expect(checkClaims(valid, expected)).toBe(true);
  });

  test('rejects a wrong audience', () => {
    expect(checkClaims({ ...valid, aud: 'other' }, expected)).toBe(false);
  });

  test('rejects a wrong tenant', () => {
    expect(checkClaims({ ...valid, tid: 'other' }, expected)).toBe(false);
  });

  test('rejects a wrong issuer', () => {
    expect(checkClaims({ ...valid, iss: 'https://login.microsoftonline.com/other/v2.0' }, expected)).toBe(false);
  });

  test('rejects a wrong nonce', () => {
    expect(checkClaims({ ...valid, nonce: 'other' }, expected)).toBe(false);
  });

  test('rejects missing nonces on both sides', () => {
    expect(checkClaims({ ...valid, nonce: undefined }, { ...expected, nonce: undefined })).toBe(false);
  });

  test('rejects an expired token', () => {
    expect(checkClaims({ ...valid, exp: now / 1000 }, expected)).toBe(false);
  });
});

describe('usernameFromClaims', () => {
  test('uses preferred_username even when email differs', () => {
    expect(usernameFromClaims({ email: 'teacher@epitech.eu', preferred_username: 'lea.martin@epitech.eu' })).toBe('lea.martin@epitech.eu');
  });

  test('ignores email alone', () => {
    expect(usernameFromClaims({ email: 'lea.martin@epitech.eu' })).toBe('');
  });

  test('normalizes preferred_username', () => {
    expect(usernameFromClaims({ preferred_username: ' Lea.Martin@EPITECH.EU ' })).toBe('lea.martin@epitech.eu');
  });
});

describe('callbackFailure', () => {
  test('a cancelled sign-in is MICROSOFT_CANCELLED', () => {
    expect(callbackFailure({ error: 'access_denied' })).toBe('MICROSOFT_CANCELLED');
  });

  test('any other error is MICROSOFT_FAILED', () => {
    expect(callbackFailure({ error: 'x' })).toBe('MICROSOFT_FAILED');
  });

  test('a code without state is MICROSOFT_FAILED', () => {
    expect(callbackFailure({ code: 'c' })).toBe('MICROSOFT_FAILED');
  });

  test('a repeated code parameter is MICROSOFT_FAILED', () => {
    expect(callbackFailure({ code: ['c1', 'c2'], state: 's' })).toBe('MICROSOFT_FAILED');
  });

  test('a code with a state is not a failure', () => {
    expect(callbackFailure({ code: 'c', state: 's' })).toBeNull();
  });
});

describe('readCookie', () => {
  test('finds the named cookie among others', () => {
    expect(readCookie('theme=dark; epiwork_ms_state=abc-123_x; other=1', 'epiwork_ms_state')).toBe('abc-123_x');
  });

  test('keeps an equals sign inside the value', () => {
    expect(readCookie('a=b=c', 'a')).toBe('b=c');
  });

  test('ignores a cookie whose name only ends with the wanted name', () => {
    expect(readCookie('xepiwork_ms_state=abc', 'epiwork_ms_state')).toBeNull();
  });

  test('returns null without the cookie or without a header', () => {
    expect(readCookie('theme=dark', 'epiwork_ms_state')).toBeNull();
    expect(readCookie(undefined, 'epiwork_ms_state')).toBeNull();
  });
});

describe('stateMatchesCookie', () => {
  test('accepts a cookie equal to the state', () => {
    expect(stateMatchesCookie('s1', 's1')).toBe(true);
  });

  test('rejects a missing cookie', () => {
    expect(stateMatchesCookie(null, 's1')).toBe(false);
  });

  test('rejects a cookie from another sign-in', () => {
    expect(stateMatchesCookie('s2', 's1')).toBe(false);
  });

  test('rejects an empty cookie and an empty state', () => {
    expect(stateMatchesCookie('', '')).toBe(false);
  });
});
