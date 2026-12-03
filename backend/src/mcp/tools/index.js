const { ToolError } = require('../toolError');
const workshopTools = require('./workshopTools');
const contentTools = require('./contentTools');
const docTools = require('./docTools');

const PRISMA_MESSAGES = {
  P2025: 'Not found.',
  P2002: 'Another workshop already uses this slug.',
};

function errorMessage(err) {
  if (err instanceof ToolError) return err.message;
  return PRISMA_MESSAGES[err.code];
}

function wrap(prisma, handler) {
  return async (args) => {
    try {
      const result = await handler(prisma, args);
      return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
    } catch (err) {
      const message = errorMessage(err);
      if (!message) throw err;
      return { isError: true, content: [{ type: 'text', text: message }] };
    }
  };
}

function registerTools(server, prisma) {
  for (const { name, title, description, inputSchema, annotations, handler } of [...workshopTools, ...contentTools, ...docTools]) {
    server.registerTool(name, { title, description, inputSchema, annotations }, wrap(prisma, handler));
  }
}

module.exports = { registerTools };
