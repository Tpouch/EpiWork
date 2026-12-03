const crypto = require('node:crypto');
const express = require('express');
const prisma = require('../db');
const { hashPassword } = require('../accounts/passwords');
const { login, startSession } = require('../accounts/accounts');
const { createMcpRouter } = require('./mcpRouter');

const REDIRECT = 'http://localhost:9999/cb';

async function resetDb() {
  await prisma.oAuthClient.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
}

describe('MCP endpoint', () => {
  let server, base;

  beforeAll(async () => {
    await resetDb();
    const passwordHash = await hashPassword('password1');
    await prisma.user.create({ data: { name: 'Admin', email: 'admin@devgoblin.fr', role: 'admin', passwordHash } });
    await prisma.user.create({ data: { name: 'Lea Martin', email: 'lea.martin@epitech.eu', role: 'student', passwordHash } });
    const app = express();
    app.use(express.json());
    app.use(createMcpRouter({ prisma, publicUrl: 'http://localhost' }));
    server = app.listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    server.close();
    await resetDb();
    await prisma.$disconnect();
  });

  function register(redirectUri) {
    return fetch(`${base}/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ redirect_uris: [redirectUri], client_name: 'Claude', token_endpoint_auth_method: 'none' }),
    });
  }

  function rpc(token, body) {
    return fetch(`${base}/api/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
  }

  async function readRpcResult(res) {
    const text = await res.text();
    const data = text.split('\n').find((line) => line.startsWith('data:'));
    return JSON.parse(data ? data.slice(5) : text);
  }

  it('serves the authorization server metadata', async () => {
    const body = await (await fetch(`${base}/.well-known/oauth-authorization-server`)).json();
    expect(body.registration_endpoint.endsWith('/register')).toBe(true);
  });

  it('runs the full OAuth flow and lists the tools', async () => {
    const registered = await register(REDIRECT);
    expect(registered.status).toBe(201);
    const { client_id: clientId } = await registered.json();

    const verifier = crypto.randomBytes(32).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const authorize = await fetch(`${base}/authorize?${new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: REDIRECT,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state: 's1',
    })}`);
    expect(authorize.status).toBe(200);
    expect(await authorize.text()).toContain('Claude');

    const loggedIn = await fetch(`${base}/api/oauth/login`, {
      method: 'POST',
      redirect: 'manual',
      body: new URLSearchParams({
        client_id: clientId,
        redirect_uri: REDIRECT,
        code_challenge: challenge,
        state: 's1',
        email: 'admin@devgoblin.fr',
        password: 'password1',
      }),
    });
    expect(loggedIn.status).toBe(302);
    const code = new URL(loggedIn.headers.get('location')).searchParams.get('code');

    const tokenRes = await fetch(`${base}/token`, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        code_verifier: verifier,
        client_id: clientId,
        redirect_uri: REDIRECT,
      }),
    });
    expect(tokenRes.status).toBe(200);
    const { access_token: token } = await tokenRes.json();

    const init = await rpc(token, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } },
    });
    expect(init.status).toBe(200);
    await init.text();

    const list = await readRpcResult(await rpc(token, { jsonrpc: '2.0', id: 2, method: 'tools/list' }));
    const names = list.result.tools.map((tool) => tool.name);
    expect(names).toHaveLength(13);
    expect(names).toContain('update_step');
  });

  it('refuses registration with a foreign redirect URI', async () => {
    const res = await register('https://evil.example/cb');
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('invalid_client_metadata');
  });

  it('answers 401 with resource metadata to a missing token', async () => {
    const res = await rpc(null, { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toContain('resource_metadata=');
  });

  it.each(['student', 'teacher'])('answers 401 to a %s session token', async (role) => {
    const user = await prisma.user.create({ data: { name: 'U', email: `${role}.user@epitech.eu`, role } });
    const { token } = await startSession(prisma, user);
    const res = await rpc(token, { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    expect(res.status).toBe(401);
  });

  it('answers 405 to GET /api/mcp', async () => {
    const { token } = await login(prisma, { email: 'admin@devgoblin.fr', password: 'password1' });
    const res = await fetch(`${base}/api/mcp`, { headers: { authorization: `Bearer ${token}` } });
    expect(res.status).toBe(405);
    expect((await res.json()).error.code).toBe(-32000);
  });
});
