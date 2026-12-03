const { renderLoginPage } = require('./loginPage');

const fields = { client_id: 'c1', redirect_uri: 'https://claude.ai/cb', code_challenge: 'ch', state: 's1' };

describe('login page', () => {
  it('escapes the client name', () => {
    const html = renderLoginPage({ clientName: '<script>x</script>', redirectHost: 'claude.ai', fields });
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>x');
  });

  it('keeps the OAuth fields as hidden inputs', () => {
    const html = renderLoginPage({ redirectHost: 'claude.ai', fields });
    for (const [name, value] of Object.entries(fields)) {
      expect(html).toContain(`<input type="hidden" name="${name}" value="${value}">`);
    }
  });

  it('escapes a hidden value that tries to break out of its attribute', () => {
    const html = renderLoginPage({ redirectHost: 'claude.ai', fields: { ...fields, state: '"><script>x</script>' } });
    expect(html).toContain('value="&quot;&gt;&lt;script&gt;x&lt;/script&gt;"');
    expect(html).not.toContain('<script>x');
  });
});
