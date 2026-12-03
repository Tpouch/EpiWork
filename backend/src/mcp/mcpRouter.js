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
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  }

  const router = express.Router();
  router.use(mcpAuthRouter({
    provider,
    issuerUrl: new URL(publicUrl),
    resourceServerUrl: resourceUrl,
    resourceName: 'EpiWork',
  }));
  router.use(createOAuthLoginRouter({ prisma, codes }));
  router.all(
    '/api/mcp',
    requireBearerAuth({
      verifier: provider,
      resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(resourceUrl),
    }),
    handleMcp,
  );
  return router;
}

module.exports = { createMcpRouter };
