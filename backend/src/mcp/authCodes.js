const { newToken } = require('../accounts/tokens');

// In-memory and single-use: codes live a few minutes, so a restart losing them is fine.
function createAuthCodeStore({ now = Date.now, ttlMs = 300000 } = {}) {
  const codes = new Map();

  function peek(code) {
    const stored = codes.get(code);
    if (!stored) return null;
    if (now() - stored.issuedAt > ttlMs) {
      codes.delete(code);
      return null;
    }
    return stored.entry;
  }

  function issue(entry) {
    const code = newToken();
    codes.set(code, { entry, issuedAt: now() });
    return code;
  }

  function consume(code) {
    const entry = peek(code);
    codes.delete(code);
    return entry;
  }

  return { issue, peek, consume };
}

module.exports = { createAuthCodeStore };
