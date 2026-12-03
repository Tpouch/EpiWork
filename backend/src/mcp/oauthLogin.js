const express = require('express');
const { AccountError, login, logout, findSessionByToken } = require('../accounts/accounts');
const { findClient } = require('./oauthProvider');
const { renderLoginPage } = require('./loginPage');

const FIELD_NAMES = ['client_id', 'redirect_uri', 'code_challenge', 'state'];
const LOGIN_PAGE_HEADERS = { 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' };
const NOT_ADMIN_MESSAGE = 'Seuls les comptes admin peuvent connecter Claude.';

function createOAuthLoginRouter({ prisma, codes }) {
  const router = express.Router();

  router.post('/api/oauth/login', express.urlencoded({ extended: false }), async (req, res) => {
    const fields = Object.fromEntries(FIELD_NAMES.map((name) => [name, String(req.body?.[name] ?? '')]));
    const client = await findClient(prisma, fields.client_id);
    if (!fields.code_challenge || !client || !client.redirect_uris.includes(fields.redirect_uri)) {
      return res.status(400).type('text').send('Invalid authorization request.');
    }

    const showError = (status, error) =>
      res.status(status).set(LOGIN_PAGE_HEADERS).type('html').send(
        renderLoginPage({
          clientName: client.client_name,
          redirectHost: new URL(fields.redirect_uri).host,
          fields,
          error,
        }),
      );

    let session;
    try {
      session = await login(prisma, { email: String(req.body?.email ?? ''), password: String(req.body?.password ?? '') });
    } catch (err) {
      if (err instanceof AccountError) return showError(401, err.message);
      throw err;
    }

    if (session.user.role !== 'admin') {
      const { sessionId } = await findSessionByToken(prisma, session.token);
      await logout(prisma, sessionId);
      return showError(403, NOT_ADMIN_MESSAGE);
    }

    const code = codes.issue({
      clientId: client.client_id,
      redirectUri: fields.redirect_uri,
      codeChallenge: fields.code_challenge,
      token: session.token,
    });
    const target = new URL(fields.redirect_uri);
    target.searchParams.set('code', code);
    if (fields.state) target.searchParams.set('state', fields.state);
    res.redirect(302, target.toString());
  });

  return router;
}

module.exports = { createOAuthLoginRouter };
