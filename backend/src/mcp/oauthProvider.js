const {
  InvalidClientMetadataError,
  InvalidGrantError,
  InvalidTokenError,
} = require('@modelcontextprotocol/sdk/server/auth/errors.js');
const { findSessionByToken } = require('../accounts/accounts');
const { isAllowedRedirectUri } = require('./redirectAllowList');

const BEARER_EXPIRY_SECONDS = 3600;

async function findClient(prisma, clientId) {
  const row = await prisma.oAuthClient.findUnique({ where: { clientId }, select: { info: true } });
  return row ? JSON.parse(row.info) : undefined;
}

function createOAuthProvider({ prisma, codes, renderAuthorizePage }) {
  function invalidCode() {
    return new InvalidGrantError('Invalid authorization code.');
  }

  return {
    clientsStore: {
      getClient: (clientId) => findClient(prisma, clientId),

      async registerClient(client) {
        const uris = client.redirect_uris;
        if (!uris?.length || !uris.every(isAllowedRedirectUri)) {
          throw new InvalidClientMetadataError('Only Claude can connect to EpiWork.');
        }
        await prisma.oAuthClient.create({
          data: { clientId: client.client_id, info: JSON.stringify(client) },
        });
        return client;
      },
    },

    async authorize(client, params, res) {
      res.set({ 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' }).type('html').send(renderAuthorizePage(client, params));
    },

    async challengeForAuthorizationCode(client, code) {
      const entry = codes.peek(code);
      if (!entry || entry.clientId !== client.client_id) throw invalidCode();
      return entry.codeChallenge;
    },

    async exchangeAuthorizationCode(client, code, _verifier, redirectUri) {
      const entry = codes.consume(code);
      if (!entry || entry.clientId !== client.client_id) throw invalidCode();
      if (redirectUri !== entry.redirectUri) throw invalidCode();
      return { access_token: entry.token, token_type: 'Bearer' };
    },

    async exchangeRefreshToken() {
      throw new InvalidGrantError('Refresh tokens are not supported.');
    },

    async verifyAccessToken(token) {
      const session = await findSessionByToken(prisma, token);
      if (!session || session.user.role !== 'admin') {
        throw new InvalidTokenError('Admin access required.');
      }
      return {
        token,
        clientId: 'epiwork',
        scopes: [],
        // The SDK bearer middleware requires a numeric expiresAt; the real lifetime is the session's.
        expiresAt: Math.floor(Date.now() / 1000) + BEARER_EXPIRY_SECONDS,
        extra: { userId: session.user.id },
      };
    },
  };
}

module.exports = { createOAuthProvider, findClient };
