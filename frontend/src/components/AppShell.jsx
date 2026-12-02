import { useEffect, useState } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import { api } from '../api';
import Logo from './Logo';
import Sidebar from './Sidebar';
import ThemeToggle from './ThemeToggle';

// Screens that need the whole width: the student's step view and the admin editors.
const FOCUS_ROUTES = {
  admin: ['/workshops/:id/edit', '/workshops/:id/docs/edit'],
  student: ['/workshops/:id'],
};

function useLiveSession(isAdmin, pathname) {
  const [live, setLive] = useState(null);
  useEffect(() => {
    if (!isAdmin) return;
    api.session().then((overview) => setLive(overview.active)).catch(() => setLive(null));
  }, [isAdmin, pathname]);
  return live;
}

function FocusBar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-canvas/85 px-4 backdrop-blur sm:px-6">
      <Link to="/" aria-label="EpiWork home"><Logo /></Link>
      <ThemeToggle />
    </header>
  );
}

export default function AppShell({ user, children }) {
  const { pathname } = useLocation();
  const isAdmin = user?.role === 'admin';
  const live = useLiveSession(isAdmin, pathname);
  const focus = FOCUS_ROUTES[isAdmin ? 'admin' : 'student'].some((pattern) => matchPath(pattern, pathname));

  if (focus) {
    return (
      <div className="min-h-dvh">
        <FocusBar />
        <main className="mx-auto w-full max-w-[1440px] p-4 sm:p-6">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col gap-3 p-3 lg:flex-row">
      <Sidebar user={user} live={live} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="hidden h-14 items-center justify-end gap-2 px-6 lg:flex">
          <ThemeToggle />
        </div>
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-1 pb-10 sm:px-4 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
