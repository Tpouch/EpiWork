const { isAllowedRedirectUri } = require('./redirectAllowList');

describe('isAllowedRedirectUri', () => {
  it.each([
    'https://claude.ai/api/mcp/auth_callback',
    'https://claude.com/api/mcp/auth_callback',
    'http://localhost:33418/callback',
    'http://127.0.0.1:5555/callback',
  ])('accepts %s', (uri) => expect(isAllowedRedirectUri(uri)).toBe(true));

  it.each([
    'https://evil.example/callback',
    'http://claude.ai/api/mcp/auth_callback',
    'https://claude.ai.evil.example/cb',
    'https://localhost/callback',
    'not a url',
  ])('refuses %s', (uri) => expect(isAllowedRedirectUri(uri)).toBe(false));
});
