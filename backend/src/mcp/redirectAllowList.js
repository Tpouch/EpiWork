const HTTPS_ORIGINS = ['https://claude.ai', 'https://claude.com'];
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1'];

// Only Claude's hosted callbacks and loopback clients may receive authorization codes.
function isAllowedRedirectUri(uri) {
  if (!URL.canParse(uri)) return false;
  const url = new URL(uri);
  if (HTTPS_ORIGINS.includes(url.origin)) return true;
  return url.protocol === 'http:' && LOOPBACK_HOSTS.includes(url.hostname);
}

module.exports = { isAllowedRedirectUri };
