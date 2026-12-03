export const ROLE_LABELS = { admin: 'Admin', teacher: 'Teacher', student: 'Student' };

export const isAdmin = (user) => user?.role === 'admin';
export const isStaff = (user) => user?.role === 'admin' || user?.role === 'teacher';
