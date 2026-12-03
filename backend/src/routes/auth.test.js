const prisma = require('../db');
const app = require('../index');
const { hashPassword } = require('../accounts/passwords');
const { login } = require('../accounts/accounts');

describe('Microsoft session handover', () => {
  let server, base, token;

  beforeAll(async () => {
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    const passwordHash = await hashPassword('password1');
    await prisma.user.create({ data: { name: 'Admin', email: 'admin@devgoblin.fr', role: 'admin', passwordHash } });
    ({ token } = await login(prisma, { email: 'admin@devgoblin.fr', password: 'password1' }));
    server = app.listen(0);
    base = `http://127.0.0.1:${server.address().port}/api`;
  });

  afterAll(async () => {
    server.close();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  test('trades the handover cookie for the session and clears it', async () => {
    const res = await fetch(`${base}/auth/microsoft/session`, {
      method: 'POST',
      headers: { Cookie: `epiwork_ms_session=${token}` },
    });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.token).toBe(token);
    expect(body.user).toMatchObject({ email: 'admin@devgoblin.fr' });
    expect(res.headers.get('set-cookie')).toMatch(/epiwork_ms_session=;.*Expires=Thu, 01 Jan 1970/);
  });

  test('refuses a request without the cookie', async () => {
    const res = await fetch(`${base}/auth/microsoft/session`, { method: 'POST' });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('NO_PENDING_SIGN_IN');
  });

  describe('Microsoft callback state guard', () => {
    const saved = {};
    const ENV = {
      MICROSOFT_TENANT_ID: 'tenant-1',
      MICROSOFT_CLIENT_ID: 'client-1',
      MICROSOFT_CLIENT_SECRET: 'secret-1',
      APP_URL: 'http://localhost:5173',
    };

    beforeAll(() => {
      for (const key of Object.keys(ENV)) saved[key] = process.env[key];
      Object.assign(process.env, ENV);
    });

    afterAll(() => {
      for (const [key, value] of Object.entries(saved)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    });

    test('redirects to MICROSOFT_STATE_INVALID without a state cookie', async () => {
      const res = await fetch(`${base}/auth/microsoft/callback?code=c&state=s`, { redirect: 'manual' });
      expect(res.status).toBe(302);
      expect(res.headers.get('location')).toBe('/login?error=MICROSOFT_STATE_INVALID');
    });

    test('redirects to MICROSOFT_STATE_INVALID when the cookie holds another state', async () => {
      const res = await fetch(`${base}/auth/microsoft/callback?code=c&state=s`, {
        redirect: 'manual',
        headers: { Cookie: 'epiwork_ms_state=other' },
      });
      expect(res.status).toBe(302);
      expect(res.headers.get('location')).toBe('/login?error=MICROSOFT_STATE_INVALID');
    });
  });
});
