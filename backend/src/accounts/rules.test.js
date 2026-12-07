const {
  DEFAULT_ADMIN_EMAIL,
  TEST_STUDENT_EMAIL,
  validatePassword,
  validateName,
  isEmail,
  isProtectedAccount,
  ACCENT_COLORS,
  validateAccentColor,
  canDeleteAccount,
  canChangeRole,
  isStaff,
  microsoftSignInKind,
  canUsePassword,
} = require('./rules');

describe('validatePassword', () => {
  test('rejects a 7 character password', () => {
    expect(validatePassword('1234567')).toBe('Password must be at least 8 characters.');
  });

  test('accepts an 8 character password', () => {
    expect(validatePassword('12345678')).toBeNull();
  });

  test('rejects a non-string password', () => {
    expect(validatePassword(12345678)).not.toBeNull();
    expect(validatePassword(undefined)).not.toBeNull();
  });
});

describe('validateName', () => {
  test('rejects an empty or blank name', () => {
    expect(validateName('   ')).toBe('Name is required.');
    expect(validateName(undefined)).toBe('Name is required.');
  });

  test('rejects a name longer than 80 characters', () => {
    expect(validateName('a'.repeat(81))).toBe('Name must be at most 80 characters.');
  });

  test('accepts a normal name', () => {
    expect(validateName(' Léa Martin ')).toBeNull();
  });
});

describe('isEmail', () => {
  test('accepts a simple address', () => {
    expect(isEmail('sam@devgoblin.fr')).toBe(true);
  });

  test('rejects text without @ or domain dot', () => {
    expect(isEmail('sam')).toBe(false);
    expect(isEmail('sam@devgoblin')).toBe(false);
    expect(isEmail(undefined)).toBe(false);
  });

  test('rejects a domain with an empty label', () => {
    expect(isEmail('sam@devgoblin..fr')).toBe(false);
  });
});

describe('canDeleteAccount', () => {
  test('refuses deleting yourself', () => {
    expect(canDeleteAccount({ actorId: 1, target: { id: 1, role: 'admin' }, adminCount: 3 })).toBe('CANNOT_DELETE_SELF');
  });

  test('refuses deleting the last admin', () => {
    expect(canDeleteAccount({ actorId: 9, target: { id: 1, role: 'admin' }, adminCount: 1 })).toBe('LAST_ADMIN');
  });

  test('allows deleting another admin when two exist', () => {
    expect(canDeleteAccount({ actorId: 1, target: { id: 2, role: 'admin' }, adminCount: 2 })).toBeNull();
  });

  test('refuses deleting the protected default admin', () => {
    const target = { id: 1, role: 'admin', email: DEFAULT_ADMIN_EMAIL };
    expect(canDeleteAccount({ actorId: 2, target, adminCount: 2 })).toBe('PROTECTED_ACCOUNT');
  });

  test('allows deleting a student', () => {
    expect(canDeleteAccount({ actorId: 1, target: { id: 5, role: 'student' }, adminCount: 1 })).toBeNull();
  });
});

describe('canChangeRole', () => {
  const student = { id: 5, role: 'student', email: 'lea@epitech.eu' };
  const admin = { id: 2, role: 'admin', email: 'sam@devgoblin.fr' };

  test('refuses a role other than student or teacher', () => {
    expect(canChangeRole({ actorId: 1, target: student, role: 'admin', adminCount: 2 })).toBe('INVALID_ROLE');
  });

  test('refuses changing your own role', () => {
    expect(canChangeRole({ actorId: 2, target: admin, role: 'teacher', adminCount: 2 })).toBe('CANNOT_CHANGE_OWN_ROLE');
  });

  test('refuses changing the base admin', () => {
    const target = { id: 3, role: 'admin', email: DEFAULT_ADMIN_EMAIL };
    expect(canChangeRole({ actorId: 2, target, role: 'teacher', adminCount: 2 })).toBe('ACCOUNT_PROTECTED');
  });

  test('refuses demoting the last admin', () => {
    expect(canChangeRole({ actorId: 1, target: admin, role: 'teacher', adminCount: 1 })).toBe('LAST_ADMIN');
  });

  test('allows student to teacher', () => {
    expect(canChangeRole({ actorId: 1, target: student, role: 'teacher', adminCount: 1 })).toBeNull();
  });

  test('allows teacher to student', () => {
    const teacher = { id: 6, role: 'teacher', email: 't@epitech.eu' };
    expect(canChangeRole({ actorId: 1, target: teacher, role: 'student', adminCount: 1 })).toBeNull();
  });

  test('allows admin to teacher when two admins exist', () => {
    expect(canChangeRole({ actorId: 1, target: admin, role: 'teacher', adminCount: 2 })).toBeNull();
  });
});

describe('isProtectedAccount', () => {
  test('the default admin is protected', () => {
    expect(isProtectedAccount({ email: 'admin@devgoblin.fr' })).toBe(true);
  });

  test('any other account is not protected', () => {
    expect(isProtectedAccount({ email: 'sam@devgoblin.fr' })).toBe(false);
    expect(isProtectedAccount(null)).toBe(false);
  });
});

describe('validateAccentColor', () => {
  test('accepts each of the 7 preset names', () => {
    expect(ACCENT_COLORS).toEqual(['lime', 'yellow', 'orange', 'pink', 'violet', 'cyan', 'green']);
    for (const color of ACCENT_COLORS) expect(validateAccentColor(color)).toBeNull();
  });

  test('rejects an unknown name, a hex code or a non-string', () => {
    expect(validateAccentColor('blue')).toBe('Pick one of the available accent colors.');
    expect(validateAccentColor('#b7ff4c')).not.toBeNull();
    expect(validateAccentColor(undefined)).not.toBeNull();
  });
});

describe('isStaff', () => {
  test('is true for admin and teacher', () => {
    expect(isStaff('admin')).toBe(true);
    expect(isStaff('teacher')).toBe(true);
  });

  test('is false for a student or an unknown role', () => {
    expect(isStaff('student')).toBe(false);
    expect(isStaff(undefined)).toBe(false);
  });
});

describe('microsoftSignInKind', () => {
  test('logs an existing student in', () => {
    expect(microsoftSignInKind({ role: 'student' }, 'lea.martin@epitech.eu')).toBe('login');
  });

  test('logs an existing teacher in whatever the email domain', () => {
    expect(microsoftSignInKind({ role: 'teacher' }, 'tina@gmail.com')).toBe('login');
  });

  test('logs an existing admin in when the email is @epitech.eu', () => {
    expect(microsoftSignInKind({ role: 'admin' }, 'sam@epitech.eu')).toBe('login');
  });

  test('sends an admin outside @epitech.eu to the password form', () => {
    expect(microsoftSignInKind({ role: 'admin' }, 'sam@devgoblin.fr')).toBe('ADMIN_USE_PASSWORD');
  });

  test('creates an unknown @epitech.eu account', () => {
    expect(microsoftSignInKind(null, 'lea.martin@epitech.eu')).toBe('create');
  });

  test('refuses an unknown account outside @epitech.eu', () => {
    expect(microsoftSignInKind(null, 'lea@gmail.com')).toBe('NOT_EPITECH_ACCOUNT');
  });

  test('refuses an unknown account on a look-alike domain', () => {
    expect(microsoftSignInKind(null, 'lea@notepitech.eu')).toBe('NOT_EPITECH_ACCOUNT');
  });
});

describe('canUsePassword', () => {
  test('is true for an admin', () => {
    expect(canUsePassword({ role: 'admin', email: 'sam@devgoblin.fr' })).toBe(true);
  });

  test('is true for the test student', () => {
    expect(canUsePassword({ role: 'student', email: TEST_STUDENT_EMAIL })).toBe(true);
  });

  test('is false for any other student', () => {
    expect(canUsePassword({ role: 'student', email: 'lea.martin@epitech.eu' })).toBe(false);
  });

  test('is false for a teacher, even with the test student email', () => {
    expect(canUsePassword({ role: 'teacher', email: 'tina@epitech.eu' })).toBe(false);
    expect(canUsePassword({ role: 'teacher', email: TEST_STUDENT_EMAIL })).toBe(false);
  });

  test('is false for no user', () => {
    expect(canUsePassword(null)).toBe(false);
  });
});
