const {
  InvalidClientMetadataError,
  InvalidGrantError,
  InvalidTokenError,
} = require('@modelcontextprotocol/sdk/server/auth/errors.js');
const prisma = require('../db');
const { startSession } = require('../accounts/accounts');
const { createAuthCodeStore } = require('./authCodes');
const { createOAuthProvider } = require('./oauthProvider');

const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';

async function resetDb() {
  await prisma.oAuthClient.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
}

describe('OAuth provider', () => {
  let provider, codes;

  beforeEach(async () => {
    await resetDb();
    codes = createAuthCodeStore();
    provider = createOAuthProvider({ prisma, codes, renderAuthorizePage: () => '<html></html>' });
  });

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  it('stores a client with Claude redirect URIs', async () => {
    await provider.clientsStore.registerClient({ client_id: 'c1', redirect_uris: [REDIRECT] });
    const client = await provider.clientsStore.getClient('c1');
    expect(client.redirect_uris).toEqual([REDIRECT]);
  });

  it('refuses a client with a foreign redirect URI', async () => {
    await expect(
      provider.clientsStore.registerClient({ client_id: 'c2', redirect_uris: ['https://evil.example/cb'] }),
    ).rejects.toThrow('Only Claude can connect to EpiWork.');
    expect(await provider.clientsStore.getClient('c2')).toBeUndefined();
  });

  it('refuses a client with no redirect URIs', async () => {
    await expect(
      provider.clientsStore.registerClient({ client_id: 'c3', redirect_uris: [] }),
    ).rejects.toThrow(InvalidClientMetadataError);
  });

  it('refuses a code exchanged without redirect_uri', async () => {
    const code = codes.issue({ clientId: 'c1', redirectUri: REDIRECT, codeChallenge: 'x', token: 'tok' });
    await expect(provider.exchangeAuthorizationCode({ client_id: 'c1' }, code)).rejects.toThrow(InvalidGrantError);
  });

  it('exchanges a code once for the session token', async () => {
    const code = codes.issue({ clientId: 'c1', redirectUri: REDIRECT, codeChallenge: 'x', token: 'tok' });
    const client = { client_id: 'c1' };
    await expect(provider.exchangeAuthorizationCode(client, code, undefined, REDIRECT)).resolves.toEqual({
      access_token: 'tok',
      token_type: 'Bearer',
    });
    await expect(provider.exchangeAuthorizationCode(client, code, undefined, REDIRECT)).rejects.toThrow(
      InvalidGrantError,
    );
  });

  it('returns the code challenge to its own client', async () => {
    const code = codes.issue({ clientId: 'c1', redirectUri: REDIRECT, codeChallenge: 'x', token: 'tok' });
    await expect(provider.challengeForAuthorizationCode({ client_id: 'c1' }, code)).resolves.toBe('x');
  });

  it('refuses a code presented by another client', async () => {
    const code = codes.issue({ clientId: 'c1', redirectUri: REDIRECT, codeChallenge: 'x', token: 'tok' });
    const other = { client_id: 'c2' };
    await expect(provider.challengeForAuthorizationCode(other, code)).rejects.toThrow(InvalidGrantError);
    await expect(provider.exchangeAuthorizationCode(other, code, undefined, REDIRECT)).rejects.toThrow(
      InvalidGrantError,
    );
  });

  it('refuses a code with another redirect_uri', async () => {
    const code = codes.issue({ clientId: 'c1', redirectUri: REDIRECT, codeChallenge: 'x', token: 'tok' });
    await expect(
      provider.exchangeAuthorizationCode({ client_id: 'c1' }, code, undefined, 'https://claude.ai/other'),
    ).rejects.toThrow(InvalidGrantError);
  });

  describe('verifyAccessToken', () => {
    let userId;

    async function tokenFor(role, email) {
      const user = await prisma.user.create({ data: { name: 'U', email, role } });
      userId = user.id;
      return (await startSession(prisma, user)).token;
    }

    it('verifies an admin session token', async () => {
      const token = await tokenFor('admin', 'admin@devgoblin.fr');
      const info = await provider.verifyAccessToken(token);
      expect(info.token).toBe(token);
      expect(info.extra.userId).toBe(userId);
      expect(typeof info.expiresAt).toBe('number');
    });

    it('rejects a student session token', async () => {
      const token = await tokenFor('student', 'lea.martin@epitech.eu');
      await expect(provider.verifyAccessToken(token)).rejects.toThrow(InvalidTokenError);
    });

    it('rejects a teacher session token', async () => {
      const token = await tokenFor('teacher', 'paul.durand@epitech.eu');
      await expect(provider.verifyAccessToken(token)).rejects.toThrow(InvalidTokenError);
    });

    it('rejects an unknown token', async () => {
      await expect(provider.verifyAccessToken('nope')).rejects.toThrow(InvalidTokenError);
    });
  });
});
