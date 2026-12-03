const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function renderLoginPage({ clientName, redirectHost, fields, error }) {
  const hidden = Object.entries(fields)
    .map(([name, value]) => `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`)
    .join('\n      ');
  const errorBlock = error ? `<p class="error">${escapeHtml(error)}</p>` : '';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Connecter Claude à EpiWork</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f5f5f4; display: grid; place-items: center; min-height: 100vh; margin: 0; }
    main { background: #fff; border-radius: 12px; padding: 2rem; width: min(24rem, 90vw); box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08); }
    h1 { font-size: 1.1rem; margin-top: 0; }
    label { display: block; margin-top: 1rem; font-size: 0.9rem; }
    input[type="email"], input[type="password"] { width: 100%; box-sizing: border-box; padding: 0.6rem; margin-top: 0.3rem; border: 1px solid #d6d3d1; border-radius: 8px; }
    button { margin-top: 1.5rem; width: 100%; padding: 0.7rem; border: 0; border-radius: 999px; background: #111; color: #fff; font-size: 1rem; cursor: pointer; }
    .error { color: #b91c1c; font-size: 0.9rem; }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(clientName || 'Une application')} (${escapeHtml(redirectHost)}) demande l'accès à EpiWork</h1>
    ${errorBlock}
    <form method="post" action="/api/oauth/login">
      ${hidden}
      <label>Email <input type="email" name="email" required autofocus></label>
      <label>Mot de passe <input type="password" name="password" required></label>
      <button type="submit">Connecter Claude</button>
    </form>
  </main>
</body>
</html>`;
}

function renderAuthorizePage(client, params) {
  return renderLoginPage({
    clientName: client.client_name,
    redirectHost: new URL(params.redirectUri).host,
    fields: {
      client_id: client.client_id,
      redirect_uri: params.redirectUri,
      code_challenge: params.codeChallenge,
      state: params.state ?? '',
    },
  });
}

module.exports = { renderLoginPage, renderAuthorizePage };
