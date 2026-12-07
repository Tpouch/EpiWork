const prisma = require('../db');
const { hashPassword } = require('./passwords');
const { readConfig, createPendingStore } = require('./microsoft');
const {
  login,
  loginWithMicrosoft,
  completeMicrosoftLogin,
  startSession,
  logout,
  findSessionByToken,
  ensureDefaultAdmin,
  ensureTestStudent,
  DEFAULT_ADMIN_EMAIL,
} = require('./accounts');
const { TEST_STUDENT_EMAIL } = require('./rules');

async function resetDb() {
  await prisma.session.deleteMany();
  await prisma.participation.deleteMany();
  await prisma.stepProgress.deleteMany();
  await prisma.user.deleteMany();
}

async function createUser({ name = 'Sam Durand', email = 'sam@devgoblin.fr', role = 'admin', password = 'admin1234' } = {}) {
  const passwordHash = password ? await hashPassword(password) : null;
  return prisma.user.create({ data: { name, email, role, passwordHash } });
}

const MICROSOFT_CONFIG = readConfig({
  MICROSOFT_TENANT_ID: 'tenant-1',
  MICROSOFT_CLIENT_ID: 'client-1',
  MICROSOFT_CLIENT_SECRET: 'secret-1',
  APP_URL: 'https://epiwork.example.com',
});
const NOW = 1_000_000_000_000;

function microsoftClaims(overrides = {}) {
  return {
    aud: 'client-1',
    tid: 'tenant-1',
    iss: 'https://login.microsoftonline.com/tenant-1/v2.0',
    nonce: 'nonce-1',
    exp: NOW / 1000 + 60,
    preferred_username: 'lea.martin@epitech.eu',
    name: 'Léa Martin',
    ...overrides,
  };
}

function tokenEndpointReturning(claims) {
  const idToken = `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;
  return async () => ({ ok: true, status: 200, json: async () => ({ id_token: idToken }) });
}

function startMicrosoftLogin() {
  const pending = createPendingStore({ now: () => NOW });
  const state = pending.add({ nonce: 'nonce-1', verifier: 'verifier-1' });
  return { pending, state };
}

function completeWith(claims, { pending, state }) {
  return completeMicrosoftLogin(prisma, {
    config: MICROSOFT_CONFIG,
    pending,
    state,
    code: 'code-1',
    now: NOW,
    fetchFn: tokenEndpointReturning(claims),
  });
}

describe('accounts: authentication', () => {
  beforeEach(resetDb);

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  test('login returns a token for the right password', async () => {
    const sam = await createUser();
    const { token, user } = await login(prisma, { email: 'sam@devgoblin.fr', password: 'admin1234' });
    expect(user.id).toBe(sam.id);
    expect(token).toMatch(/^[0-9a-f]{64}$/);
  });

  test('refuses password login for a student even with the right password', async () => {
    await createUser({ name: 'Lea Martin', email: 'lea.martin@epitech.eu', role: 'student' });
    await expect(login(prisma, { email: 'lea.martin@epitech.eu', password: 'admin1234' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('refuses password login for a teacher even with the right password', async () => {
    await createUser({ name: 'Tina Roux', email: 'tina@epitech.eu', role: 'teacher' });
    await expect(login(prisma, { email: 'tina@epitech.eu', password: 'admin1234' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('refuses password login for a student with a wrong password', async () => {
    await createUser({ name: 'Lea Martin', email: 'lea.martin@epitech.eu', role: 'student' });
    await expect(login(prisma, { email: 'lea.martin@epitech.eu', password: 'nope-nope' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('refuses password login for a teacher with a wrong password', async () => {
    await createUser({ name: 'Tina Roux', email: 'tina@epitech.eu', role: 'teacher' });
    await expect(login(prisma, { email: 'tina@epitech.eu', password: 'nope-nope' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('refuses password login for a student without a password', async () => {
    await createUser({ name: 'Lea Martin', email: 'lea.martin@epitech.eu', role: 'student', password: null });
    await expect(login(prisma, { email: 'lea.martin@epitech.eu', password: 'whatever1' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('still logs an admin in with email and password', async () => {
    await createUser();
    await expect(login(prisma, { email: 'sam@devgoblin.fr', password: 'admin1234' })).resolves.toMatchObject({ user: { role: 'admin' } });
  });

  test('startSession returns a token that resolves to the user', async () => {
    const lea = await createUser({ name: 'Lea Martin', email: 'lea.martin@epitech.eu', role: 'student', password: null });
    const { token, user } = await startSession(prisma, lea);
    expect((await findSessionByToken(prisma, token)).user).toEqual(user);
  });

  test('login returns the saved accent color', async () => {
    const sam = await createUser();
    await prisma.user.update({ where: { id: sam.id }, data: { accentColor: 'pink' } });
    const { user } = await login(prisma, { email: 'sam@devgoblin.fr', password: 'admin1234' });
    expect(user.accentColor).toBe('pink');
  });

  test('login accepts the email with different case and spaces', async () => {
    await createUser();
    await expect(login(prisma, { email: ' Sam@DevGoblin.fr ', password: 'admin1234' })).resolves.toHaveProperty('token');
  });

  test('login refuses a wrong password', async () => {
    await createUser();
    await expect(login(prisma, { email: 'sam@devgoblin.fr', password: 'nope-nope' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('login with an empty body is refused with 401', async () => {
    await expect(login(prisma, {})).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('login with a non-string password is refused with 401', async () => {
    await createUser();
    await expect(login(prisma, { email: 'sam@devgoblin.fr', password: 12345678 }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('login refuses an unknown email with the same error', async () => {
    await expect(login(prisma, { email: 'ghost@epitech.eu', password: 'whatever1' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  test('findSessionByToken never exposes the password hash', async () => {
    await createUser();
    const { token } = await login(prisma, { email: 'sam@devgoblin.fr', password: 'admin1234' });
    const session = await findSessionByToken(prisma, token);
    expect(Object.keys(session.user).sort((a, b) => a.localeCompare(b))).toEqual(['accentColor', 'email', 'id', 'isProtected', 'name', 'role']);
  });

  test('findSessionByToken returns null for an unknown token', async () => {
    expect(await findSessionByToken(prisma, 'not-a-real-token')).toBeNull();
  });

  test('logout makes the token unusable', async () => {
    await createUser();
    const { token } = await login(prisma, { email: 'sam@devgoblin.fr', password: 'admin1234' });
    const { sessionId } = await findSessionByToken(prisma, token);
    await logout(prisma, sessionId);
    expect(await findSessionByToken(prisma, token)).toBeNull();
  });

  test('loginWithMicrosoft logs an existing teacher in with that role', async () => {
    const tina = await createUser({ name: 'Tina Roux', email: 'tina@epitech.eu', role: 'teacher', password: null });
    const { token, user } = await loginWithMicrosoft(prisma, { email: 'Tina@Epitech.eu', name: 'Someone Else' });
    expect(user).toMatchObject({ id: tina.id, name: 'Tina Roux', role: 'teacher' });
    expect((await findSessionByToken(prisma, token)).user.id).toBe(tina.id);
  });

  test('loginWithMicrosoft creates a student named from the claim', async () => {
    const { user } = await loginWithMicrosoft(prisma, { email: 'lea.martin@epitech.eu', name: '  Léa Martin ' });
    expect(user).toMatchObject({ name: 'Léa Martin', email: 'lea.martin@epitech.eu', role: 'student' });
    expect(await prisma.user.count()).toBe(1);
  });

  test('loginWithMicrosoft names a student from the email without a name claim', async () => {
    const { user } = await loginWithMicrosoft(prisma, { email: 'lea.martin@epitech.eu', name: undefined });
    expect(user.name).toBe('Lea Martin');
  });

  test('loginWithMicrosoft caps a long claimed name at 80 characters', async () => {
    const { user } = await loginWithMicrosoft(prisma, { email: 'lea.martin@epitech.eu', name: 'L'.repeat(100) });
    expect(user.name).toBe('L'.repeat(80));
  });

  test('loginWithMicrosoft logs in an admin whose email is @epitech.eu', async () => {
    const sam = await createUser({ email: 'sam@epitech.eu' });
    const { token, user } = await loginWithMicrosoft(prisma, { email: 'Sam@Epitech.eu', name: 'Sam' });
    expect(user).toMatchObject({ id: sam.id, role: 'admin' });
    expect((await findSessionByToken(prisma, token)).user.id).toBe(sam.id);
  });

  test('loginWithMicrosoft refuses an admin with ADMIN_USE_PASSWORD', async () => {
    await createUser();
    await expect(loginWithMicrosoft(prisma, { email: 'sam@devgoblin.fr', name: 'Sam' }))
      .rejects.toMatchObject({ status: 403, code: 'ADMIN_USE_PASSWORD' });
    expect(await prisma.session.count()).toBe(0);
  });

  test('loginWithMicrosoft refuses an unknown non-Epitech email without creating it', async () => {
    await expect(loginWithMicrosoft(prisma, { email: 'lea@gmail.com', name: 'Lea' }))
      .rejects.toMatchObject({ status: 403, code: 'NOT_EPITECH_ACCOUNT' });
    expect(await prisma.user.count()).toBe(0);
  });

  test('completeMicrosoftLogin creates a student for a new @epitech.eu UPN with a working token', async () => {
    const { token } = await completeWith(microsoftClaims(), startMicrosoftLogin());
    const session = await findSessionByToken(prisma, token);
    expect(session.user).toMatchObject({ email: 'lea.martin@epitech.eu', name: 'Léa Martin', role: 'student' });
  });

  test('completeMicrosoftLogin refuses a replayed state with MICROSOFT_STATE_INVALID', async () => {
    const login = startMicrosoftLogin();
    await completeWith(microsoftClaims(), login);
    await expect(completeWith(microsoftClaims(), login)).rejects.toMatchObject({ code: 'MICROSOFT_STATE_INVALID' });
  });

  test('completeMicrosoftLogin refuses a wrong nonce with MICROSOFT_FAILED', async () => {
    await expect(completeWith(microsoftClaims({ nonce: 'other' }), startMicrosoftLogin()))
      .rejects.toMatchObject({ code: 'MICROSOFT_FAILED' });
    expect(await prisma.user.count()).toBe(0);
  });

  test('completeMicrosoftLogin refuses claims without preferred_username with MICROSOFT_FAILED', async () => {
    const claims = microsoftClaims({ preferred_username: undefined, email: 'lea.martin@epitech.eu' });
    await expect(completeWith(claims, startMicrosoftLogin())).rejects.toMatchObject({ code: 'MICROSOFT_FAILED' });
    expect(await prisma.user.count()).toBe(0);
  });

  test('completeMicrosoftLogin refuses an admin with ADMIN_USE_PASSWORD', async () => {
    await createUser();
    await expect(completeWith(microsoftClaims({ preferred_username: 'sam@devgoblin.fr' }), startMicrosoftLogin()))
      .rejects.toMatchObject({ code: 'ADMIN_USE_PASSWORD' });
  });

  test('completeMicrosoftLogin matches the UPN, not a different email claim', async () => {
    const tina = await createUser({ name: 'Tina Roux', email: 'tina@epitech.eu', role: 'teacher', password: null });
    const claims = microsoftClaims({ email: 'tina@epitech.eu', preferred_username: 'lea.martin@epitech.eu' });
    const { token } = await completeWith(claims, startMicrosoftLogin());
    const session = await findSessionByToken(prisma, token);
    expect(session.user.id).not.toBe(tina.id);
    expect(session.user.email).toBe('lea.martin@epitech.eu');
  });

  test('ensureDefaultAdmin does nothing without a password', async () => {
    expect(await ensureDefaultAdmin(prisma, undefined)).toBe('missing-password');
    expect(await prisma.user.count()).toBe(0);
  });

  test('ensureDefaultAdmin creates the admin who can then log in', async () => {
    expect(await ensureDefaultAdmin(prisma, 'from-env-123')).toBe('created');
    const { user } = await login(prisma, { email: DEFAULT_ADMIN_EMAIL, password: 'from-env-123' });
    expect(user).toMatchObject({ name: 'Admin', role: 'admin' });
  });

  test('ensureDefaultAdmin keeps a password the admin already has', async () => {
    await ensureDefaultAdmin(prisma, 'first-password');
    expect(await ensureDefaultAdmin(prisma, 'second-password')).toBe('unchanged');
    await expect(login(prisma, { email: DEFAULT_ADMIN_EMAIL, password: 'first-password' })).resolves.toHaveProperty('token');
  });

  test('ensureDefaultAdmin sets a password on an existing admin without one', async () => {
    await createUser({ name: 'Admin', email: DEFAULT_ADMIN_EMAIL, role: 'admin', password: null });
    expect(await ensureDefaultAdmin(prisma, 'from-env-123')).toBe('password-set');
  });

  test('ensureTestStudent does nothing without a password', async () => {
    expect(await ensureTestStudent(prisma, undefined)).toBe('missing-password');
    expect(await prisma.user.count()).toBe(0);
  });

  test('ensureTestStudent creates a student who can log in with a password', async () => {
    expect(await ensureTestStudent(prisma, 'from-env-123')).toBe('created');
    const { user } = await login(prisma, { email: TEST_STUDENT_EMAIL, password: 'from-env-123' });
    expect(user).toMatchObject({ name: 'Test Student', role: 'student' });
  });

  test('ensureTestStudent resets the password to the one from the environment', async () => {
    await ensureTestStudent(prisma, 'first-password');
    expect(await ensureTestStudent(prisma, 'second-password')).toBe('password-set');
    await expect(login(prisma, { email: TEST_STUDENT_EMAIL, password: 'first-password' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    await expect(login(prisma, { email: TEST_STUDENT_EMAIL, password: 'second-password' })).resolves.toHaveProperty('token');
  });

  test('ensureTestStudent signs the test student out when the password changes', async () => {
    await ensureTestStudent(prisma, 'first-password');
    const { token } = await login(prisma, { email: TEST_STUDENT_EMAIL, password: 'first-password' });
    await ensureTestStudent(prisma, 'second-password');
    expect(await findSessionByToken(prisma, token)).toBeNull();
  });

  test('ensureTestStudent keeps sessions when restarted with the same password', async () => {
    await ensureTestStudent(prisma, 'same-password');
    const { token } = await login(prisma, { email: TEST_STUDENT_EMAIL, password: 'same-password' });
    expect(await ensureTestStudent(prisma, 'same-password')).toBe('unchanged');
    expect(await findSessionByToken(prisma, token)).not.toBeNull();
  });

  test('ensureTestStudent without a password disables an existing test student', async () => {
    await ensureTestStudent(prisma, 'from-env-123');
    const { token } = await login(prisma, { email: TEST_STUDENT_EMAIL, password: 'from-env-123' });
    expect(await ensureTestStudent(prisma, undefined)).toBe('missing-password');
    await expect(login(prisma, { email: TEST_STUDENT_EMAIL, password: 'from-env-123' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(await findSessionByToken(prisma, token)).toBeNull();
  });

  test('ensureTestStudent leaves a non student account on that email untouched', async () => {
    await createUser({ name: 'Tina Roux', email: TEST_STUDENT_EMAIL, role: 'teacher', password: null });
    expect(await ensureTestStudent(prisma, 'from-env-123')).toBe('email-taken');
    const tina = await prisma.user.findUnique({ where: { email: TEST_STUDENT_EMAIL } });
    expect(tina).toMatchObject({ role: 'teacher', passwordHash: null });
  });
});
