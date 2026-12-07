const { hashPassword, verifyPassword } = require('./passwords');
const { newToken, hashToken } = require('./tokens');
const {
  DEFAULT_ADMIN_EMAIL,
  TEST_STUDENT_EMAIL,
  MAX_NAME_LENGTH,
  validatePassword,
  validateName,
  isEmail,
  isProtectedAccount,
  validateAccentColor,
  canDeleteAccount,
  canChangeRole,
  microsoftSignInKind,
  canUsePassword,
} = require('./rules');
const { normalizeEmail, nameFromEpitechEmail } = require('../sessions/joinIdentity');
const { exchangeCode, checkClaims, usernameFromClaims } = require('./microsoft');

const PUBLIC_FIELDS = { id: true, name: true, email: true, role: true, accentColor: true };
const DEFAULT_ACCENT_COLOR = 'lime';

class AccountError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'AccountError';
    this.status = status;
    this.code = code;
  }
}

function toPublic(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    accentColor: user.accentColor ?? DEFAULT_ACCENT_COLOR,
    isProtected: isProtectedAccount(user),
  };
}

async function findByEmail(prisma, email) {
  if (!email) return null;
  return prisma.user.findUnique({ where: { email } });
}

function assertValid(code, message) {
  if (message) throw new AccountError(400, code, message);
}

async function assertEmailFree(prisma, email, exceptUserId = null) {
  const owner = await findByEmail(prisma, email);
  if (owner && owner.id !== exceptUserId) {
    throw new AccountError(409, 'EMAIL_TAKEN', 'This email is already in use.');
  }
}

function passwordAdminOnly() {
  return new AccountError(409, 'PASSWORD_ADMIN_ONLY', 'Only admin accounts have a password.');
}

async function startSession(prisma, user) {
  const token = newToken();
  await prisma.session.create({ data: { tokenHash: hashToken(token), userId: user.id } });
  return { token, user: toPublic(user) };
}

async function login(prisma, { email, password }) {
  const user = await findByEmail(prisma, normalizeEmail(email));
  const valid = canUsePassword(user) ? await verifyPassword(password, user.passwordHash) : false;
  if (!valid) {
    throw new AccountError(401, 'INVALID_CREDENTIALS', 'Wrong email or password. Ask another admin if you forgot it.');
  }
  return startSession(prisma, user);
}

const MICROSOFT_REFUSALS = {
  ADMIN_USE_PASSWORD: 'Admins sign in with their email and password.',
  NOT_EPITECH_ACCOUNT: 'Sign in with your Epitech Microsoft account.',
};

async function loginWithMicrosoft(prisma, { email, name }) {
  const normalized = normalizeEmail(email);
  const existing = await findByEmail(prisma, normalized);
  const kind = microsoftSignInKind(existing, normalized);
  if (MICROSOFT_REFUSALS[kind]) throw new AccountError(403, kind, MICROSOFT_REFUSALS[kind]);
  if (kind === 'login') return startSession(prisma, existing);
  const claimedName = typeof name === 'string' ? name.trim() : '';
  const fullName = claimedName || nameFromEpitechEmail(normalized) || normalized;
  const user = await prisma.user.create({
    data: { name: fullName.slice(0, MAX_NAME_LENGTH).trim(), email: normalized, role: 'student' },
  });
  return startSession(prisma, user);
}

const MICROSOFT_FAILURES = {
  MICROSOFT_STATE_INVALID: 'This sign-in expired or was already used. Try again.',
  MICROSOFT_FAILED: 'Microsoft sign-in failed. Try again.',
};

// The reason is for the server log only: the browser just gets the code.
function microsoftFailure(code, reason) {
  return Object.assign(new AccountError(400, code, MICROSOFT_FAILURES[code]), { reason });
}

// Errors from the token request itself are left unwrapped: they are unexpected
// and the route logs them.
async function completeMicrosoftLogin(prisma, { config, pending, state, code, now, fetchFn }) {
  const entry = pending.take(state);
  if (!entry) throw microsoftFailure('MICROSOFT_STATE_INVALID', 'state unknown or expired');
  const claims = await exchangeCode(config, { code, verifier: entry.verifier }, fetchFn);
  const expected = { clientId: config.clientId, tenantId: config.tenantId, nonce: entry.nonce, now };
  if (!checkClaims(claims, expected)) throw microsoftFailure('MICROSOFT_FAILED', 'id token claims rejected (aud, tid, iss, nonce or exp)');
  const username = usernameFromClaims(claims);
  if (!username) throw microsoftFailure('MICROSOFT_FAILED', 'id token has no preferred_username');
  return loginWithMicrosoft(prisma, { email: username, name: claims.name });
}

async function logout(prisma, sessionId) {
  await prisma.session.deleteMany({ where: { id: sessionId } });
}

async function findSessionByToken(prisma, token) {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, user: { select: PUBLIC_FIELDS } },
  });
  return session ? { sessionId: session.id, user: toPublic(session.user) } : null;
}

// ADMIN_PASSWORD is only the *initial* password: once the admin has one
// (possibly changed from My account), startup must not overwrite it.
async function ensureDefaultAdmin(prisma, password) {
  if (!password) return 'missing-password';
  const existing = await findByEmail(prisma, DEFAULT_ADMIN_EMAIL);
  if (existing?.passwordHash) return 'unchanged';
  const passwordHash = await hashPassword(password);
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { passwordHash } });
    return 'password-set';
  }
  await prisma.user.create({ data: { name: 'Admin', email: DEFAULT_ADMIN_EMAIL, role: 'admin', passwordHash } });
  return 'created';
}

// Removing TEST_STUDENT_PASSWORD must turn the account off, not leave the last password working.
async function disableTestStudent(prisma) {
  const where = { email: TEST_STUDENT_EMAIL, role: 'student' };
  await prisma.$transaction([
    prisma.user.updateMany({ where, data: { passwordHash: null } }),
    prisma.session.deleteMany({ where: { user: where } }),
  ]);
  return 'missing-password';
}

// Unlike the admin, TEST_STUDENT_PASSWORD stays the source of truth: the test
// student cannot change its password, so each startup applies the current one.
// A new password signs out whoever held the old one.
async function ensureTestStudent(prisma, password) {
  if (!password) return disableTestStudent(prisma);
  const existing = await findByEmail(prisma, TEST_STUDENT_EMAIL);
  if (existing && existing.role !== 'student') return 'email-taken';
  if (!existing) {
    const passwordHash = await hashPassword(password);
    await prisma.user.create({ data: { name: 'Test Student', email: TEST_STUDENT_EMAIL, role: 'student', passwordHash } });
    return 'created';
  }
  if (await verifyPassword(password, existing.passwordHash)) return 'unchanged';
  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: existing.id }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId: existing.id } }),
  ]);
  return 'password-set';
}

function invalidEmail() {
  return new AccountError(400, 'INVALID_EMAIL', 'Enter a valid email address.');
}

async function updateProfile(prisma, user, { name, email }) {
  if (isProtectedAccount(user)) {
    throw new AccountError(409, 'ACCOUNT_PROTECTED', "The base admin account can't be renamed. Only its password can change.");
  }
  assertValid('INVALID_NAME', validateName(name));
  const data = { name: name.trim() };
  const newEmail = email === undefined ? user.email : normalizeEmail(email);
  if (newEmail !== user.email) {
    if (user.role !== 'admin') throw new AccountError(400, 'EMAIL_LOCKED', "Your Epitech email can't be changed.");
    if (!isEmail(newEmail)) throw invalidEmail();
    await assertEmailFree(prisma, newEmail, user.id);
    data.email = newEmail;
  }
  return toPublic(await prisma.user.update({ where: { id: user.id }, data, select: PUBLIC_FIELDS }));
}

// Separate from updateProfile on purpose: the protected base admin may still pick its color.
async function updateAppearance(prisma, userId, accentColor) {
  assertValid('INVALID_ACCENT_COLOR', validateAccentColor(accentColor));
  return toPublic(await prisma.user.update({ where: { id: userId }, data: { accentColor }, select: PUBLIC_FIELDS }));
}

async function changePassword(prisma, { userId, sessionId }, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (user && user.role !== 'admin') throw passwordAdminOnly();
  // 400, not 401: the frontend treats any 401 as "your session is gone".
  if (!(await verifyPassword(currentPassword, user?.passwordHash))) {
    throw new AccountError(400, 'WRONG_PASSWORD', 'Current password is wrong.');
  }
  assertValid('INVALID_PASSWORD', validatePassword(newPassword));
  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId, id: { not: sessionId } } }),
  ]);
}

async function listAccounts(prisma) {
  const users = await prisma.user.findMany({ select: PUBLIC_FIELDS, orderBy: [{ role: 'asc' }, { name: 'asc' }] });
  return users.map(toPublic);
}

async function createAdmin(prisma, { name, email, password }) {
  assertValid('INVALID_NAME', validateName(name));
  const normalized = normalizeEmail(email);
  if (!isEmail(normalized)) throw invalidEmail();
  assertValid('INVALID_PASSWORD', validatePassword(password));
  await assertEmailFree(prisma, normalized);
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name: name.trim(), email: normalized, role: 'admin', passwordHash },
    select: PUBLIC_FIELDS,
  });
  return toPublic(user);
}

async function findAccountOrThrow(prisma, userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AccountError(404, 'ACCOUNT_NOT_FOUND', 'Account not found.');
  return user;
}

async function resetPassword(prisma, userId, password) {
  const user = await findAccountOrThrow(prisma, userId);
  if (user.role !== 'admin') throw passwordAdminOnly();
  assertValid('INVALID_PASSWORD', validatePassword(password));
  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);
}

const DELETE_REFUSALS = {
  CANNOT_DELETE_SELF: "You can't delete your own account.",
  PROTECTED_ACCOUNT: "The base admin account can't be deleted.",
  LAST_ADMIN: "You can't delete the last admin.",
};

async function deleteAccount(prisma, actorId, targetId) {
  const target = await findAccountOrThrow(prisma, targetId);
  const adminCount = await prisma.user.count({ where: { role: 'admin' } });
  const refusal = canDeleteAccount({ actorId, target, adminCount });
  if (refusal) throw new AccountError(409, refusal, DELETE_REFUSALS[refusal]);
  await prisma.$transaction([
    prisma.stepProgress.deleteMany({ where: { studentId: targetId } }),
    prisma.participation.deleteMany({ where: { studentId: targetId } }),
    prisma.session.deleteMany({ where: { userId: targetId } }),
    prisma.user.delete({ where: { id: targetId } }),
  ]);
}

async function addTeacher(prisma, { name, email }) {
  assertValid('INVALID_NAME', validateName(name));
  const normalized = normalizeEmail(email);
  if (!isEmail(normalized)) throw invalidEmail();
  const existing = await findByEmail(prisma, normalized);
  if (!existing) {
    const user = await prisma.user.create({
      data: { name: name.trim(), email: normalized, role: 'teacher' },
      select: PUBLIC_FIELDS,
    });
    return toPublic(user);
  }
  if (existing.role !== 'student') throw new AccountError(409, 'EMAIL_TAKEN', 'This email is already in use.');
  return setRole(prisma, existing.id, 'teacher');
}

const ROLE_REFUSALS = {
  INVALID_ROLE: 'Role must be student or teacher.',
  CANNOT_CHANGE_OWN_ROLE: "You can't change your own role.",
  ACCOUNT_PROTECTED: "The base admin account's role can't be changed.",
  LAST_ADMIN: "You can't demote the last admin.",
};

// Sessions end with the role change so no stale permissions outlive it.
async function setRole(prisma, userId, role) {
  const [user] = await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { role }, select: PUBLIC_FIELDS }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);
  return toPublic(user);
}

async function changeRole(prisma, actorId, targetId, role) {
  const target = await findAccountOrThrow(prisma, targetId);
  const adminCount = await prisma.user.count({ where: { role: 'admin' } });
  const refusal = canChangeRole({ actorId, target, role, adminCount });
  if (refusal) throw new AccountError(refusal === 'INVALID_ROLE' ? 400 : 409, refusal, ROLE_REFUSALS[refusal]);
  return setRole(prisma, targetId, role);
}

module.exports = {
  AccountError,
  DEFAULT_ADMIN_EMAIL,
  PUBLIC_FIELDS,
  findByEmail,
  assertValid,
  assertEmailFree,
  startSession,
  login,
  loginWithMicrosoft,
  completeMicrosoftLogin,
  logout,
  findSessionByToken,
  ensureDefaultAdmin,
  ensureTestStudent,
  updateProfile,
  updateAppearance,
  changePassword,
  listAccounts,
  createAdmin,
  resetPassword,
  deleteAccount,
  addTeacher,
  changeRole,
};
