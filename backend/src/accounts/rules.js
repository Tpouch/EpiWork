const DEFAULT_ADMIN_EMAIL = 'admin@devgoblin.fr';
// Nobody owns this Microsoft account: the student account staff use to try workshops.
const TEST_STUDENT_EMAIL = 'eleve.test@devgoblin.fr';
const STAFF_ROLES = ['admin', 'teacher'];
const MIN_PASSWORD_LENGTH = 8;
const MAX_NAME_LENGTH = 80;
const EMAIL_SHAPE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
// Names only: the frontend owns the exact colors (all readable with dark text).
const ACCENT_COLORS = ['lime', 'yellow', 'orange', 'pink', 'violet', 'cyan', 'green'];

function isStaff(role) {
  return STAFF_ROLES.includes(role);
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

function validateName(name) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) return 'Name is required.';
  if (trimmed.length > MAX_NAME_LENGTH) return `Name must be at most ${MAX_NAME_LENGTH} characters.`;
  return null;
}

function isEmail(email) {
  return typeof email === 'string' && EMAIL_SHAPE.test(email);
}

function validateAccentColor(color) {
  return ACCENT_COLORS.includes(color) ? null : 'Pick one of the available accent colors.';
}

// The default admin is the account of last resort: only its password may change.
function isProtectedAccount(user) {
  return user?.email === DEFAULT_ADMIN_EMAIL;
}

function canDeleteAccount({ actorId, target, adminCount }) {
  if (target.id === actorId) return 'CANNOT_DELETE_SELF';
  if (isProtectedAccount(target)) return 'PROTECTED_ACCOUNT';
  if (target.role === 'admin' && adminCount <= 1) return 'LAST_ADMIN';
  return null;
}

const ASSIGNABLE_ROLES = ['student', 'teacher'];

function canChangeRole({ actorId, target, role, adminCount }) {
  if (!ASSIGNABLE_ROLES.includes(role)) return 'INVALID_ROLE';
  if (target.id === actorId) return 'CANNOT_CHANGE_OWN_ROLE';
  if (isProtectedAccount(target)) return 'ACCOUNT_PROTECTED';
  if (target.role === 'admin' && adminCount <= 1) return 'LAST_ADMIN';
  return null;
}

const EPITECH_DOMAIN = '@epitech.eu';

// Existing students and teachers sign in whatever their email; new accounts and
// admins need an Epitech email, since guests of the tenant share its tid.
function microsoftSignInKind(existingUser, email) {
  const epitech = isEmail(email) && email.endsWith(EPITECH_DOMAIN);
  if (existingUser?.role === 'admin') return epitech ? 'login' : 'ADMIN_USE_PASSWORD';
  if (existingUser) return 'login';
  return epitech ? 'create' : 'NOT_EPITECH_ACCOUNT';
}

// Everyone else signs in with Microsoft. The email check, not the presence of a
// password hash, keeps an admin demoted to student from keeping password login.
function canUsePassword(user) {
  if (user?.role === 'admin') return true;
  return user?.role === 'student' && user.email === TEST_STUDENT_EMAIL;
}

module.exports = {
  DEFAULT_ADMIN_EMAIL,
  TEST_STUDENT_EMAIL,
  MAX_NAME_LENGTH,
  validatePassword,
  validateName,
  isEmail,
  isProtectedAccount,
  ACCENT_COLORS,
  validateAccentColor,
  canDeleteAccount,
  canChangeRole,
  STAFF_ROLES,
  isStaff,
  microsoftSignInKind,
  canUsePassword,
};
