const express = require('express');
const prisma = require('../db');
const { hashPassword } = require('../accounts/passwords');
const { findSessionByToken } = require('../accounts/accounts');
const { createAuthCodeStore } = require('./authCodes');
const { createOAuthLoginRouter } = require('./oauthLogin');

const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';

async function resetDb() {
  await prisma.oAuthClient.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
}

describe('OAuth login route', () => {
  let server, base, codes, student;

  beforeAll(async () => {
    await resetDb();
    const passwordHash = await hashPassword('password1');
    await prisma.user.create({ data: { name: 'Admin', email: 'admin@devgoblin.fr', role: 'admin', passwordHash } });
    student = await prisma.user.create({ data: { name: 'Lea Martin', email: 'lea.martin@epitech.eu', role: 'student', passwordHash } });
    await prisma.oAuthClient.create({
      data: { clientId: 'c1', info: JSON.stringify({ client_id: 'c1', redirect_uris: [REDIRECT] }) },
    });
    codes = createAuthCodeStore();
    const app = express();
    app.use(createOAuthLoginRouter({ prisma, codes }));
    server = app.listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    server.close();
    await resetDb();
    await prisma.$disconnect();
  });

  function post(overrides) {
    const body = new URLSearchParams({
      client_id: 'c1',
      redirect_uri: REDIRECT,
      code_challenge: 'ch',
      state: 's1',
      email: 'admin@devgoblin.fr',
      password: 'password1',
      ...overrides,
    });
    return fetch(`${base}/api/oauth/login`, { method: 'POST', body, redirect: 'manual' });
  }

  it('redirects an admin to Claude with a code and the state', async () => {
    const res = await post({});
    expect(res.status).toBe(302);
    const location = new URL(res.headers.get('location'));
    expect(location.origin + location.pathname).toBe(REDIRECT);
    expect(location.searchParams.get('state')).toBe('s1');
    const entry = codes.peek(location.searchParams.get('code'));
    expect((await findSessionByToken(prisma, entry.token)).user.role).toBe('admin');
  });

  it('re-renders the form on a wrong password', async () => {
    const res = await post({ password: 'nope' });
    expect(res.status).toBe(401);
    expect(await res.text()).toContain('name="client_id" value="c1"');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
  });

  it('refuses a student password login without opening a session', async () => {
    const res = await post({ email: 'lea.martin@epitech.eu' });
    expect(res.status).toBe(401);
    expect(await prisma.session.count({ where: { userId: student.id } })).toBe(0);
  });

  it('refuses a redirect_uri that the client did not register', async () => {
    const res = await post({ redirect_uri: 'https://evil.example/cb' });
    expect(res.status).toBe(400);
    expect(res.headers.get('location')).toBeNull();
  });

  it('accepts a loopback redirect_uri on another port', async () => {
    await prisma.oAuthClient.create({
      data: { clientId: 'c2', info: JSON.stringify({ client_id: 'c2', redirect_uris: ['http://localhost:9999/cb'] }) },
    });
    const res = await post({ client_id: 'c2', redirect_uri: 'http://localhost:8888/cb' });
    expect(res.status).toBe(302);
    const location = new URL(res.headers.get('location'));
    expect(location.origin + location.pathname).toBe('http://localhost:8888/cb');
    expect(codes.peek(location.searchParams.get('code')).redirectUri).toBe('http://localhost:8888/cb');
  });

  it('refuses a loopback redirect_uri with another path', async () => {
    const res = await post({ client_id: 'c2', redirect_uri: 'http://localhost:8888/other' });
    expect(res.status).toBe(400);
  });

  it('refuses an unknown client_id', async () => {
    const res = await post({ client_id: 'nope' });
    expect(res.status).toBe(400);
  });

  it('refuses a missing code_challenge', async () => {
    const res = await post({ code_challenge: '' });
    expect(res.status).toBe(400);
  });

  it('answers 400 to a POST without a form body', async () => {
    const res = await fetch(`${base}/api/oauth/login`, { method: 'POST', redirect: 'manual' });
    expect(res.status).toBe(400);
    expect(await res.text()).toBe('Invalid authorization request.');
  });
});
