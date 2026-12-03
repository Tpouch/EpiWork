const express = require('express');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { mcpAuthRouter, getOAuthProtectedResourceMetadataUrl } = require('@modelcontextprotocol/sdk/server/auth/router.js');
const { requireBearerAuth } = require('@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js');
const { createAuthCodeStore } = require('./authCodes');
const { createOAuthProvider } = require('./oauthProvider');
const { renderAuthorizePage } = require('./loginPage');
const { createOAuthLoginRouter } = require('./oauthLogin');
const { registerTools } = require('./tools');

function createMcpRouter({ prisma, publicUrl }) {
  const codes = createAuthCodeStore();
  const provider = createOAuthProvider({ prisma, codes, renderAuthorizePage });
  const resourceUrl = new URL('/api/mcp', publicUrl);

  // Stateless: every request gets its own server and transport.
  async function handleMcp(req, res) {
    const server = new McpServer({ name: 'epiwork', version: '1.0.0' });
    registerTools(server, prisma);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      // Best-effort cleanup of a finished request: a close error has nowhere useful to go.
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }

  function methodNotAllowed(req, res) {
    res.status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null });
  }

  const router = express.Router();
  router.use(mcpAuthRouter({
    provider,
    issuerUrl: new URL(publicUrl),
    resourceServerUrl: resourceUrl,
    resourceName: 'EpiWork',
  }));
  router.use(createOAuthLoginRouter({ prisma, codes }));
  const requireAdminToken = requireBearerAuth({
    verifier: provider,
    resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(resourceUrl),
  });
  router.post('/api/mcp', requireAdminToken, handleMcp);
  router.get('/api/mcp', requireAdminToken, methodNotAllowed);
  router.delete('/api/mcp', requireAdminToken, methodNotAllowed);
  return router;
}

module.exports = { createMcpRouter };
