import { useEffect, useState } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import { api } from '../api';
import { ACCENTS } from '../lib/accent';
import AnimatedBackground from './AnimatedBackground';
import Logo from './Logo';
import Sidebar from './Sidebar';
import ThemeToggle from './ThemeToggle';
import { isStaff } from '@/lib/roles';

// Screens that need the whole width: the student's step view and the admin editors.
const FOCUS_ROUTES = {
  admin: ['/workshops/:id/edit', '/workshops/:id/docs/edit'],
  student: ['/workshops/:id'],
};

function useLiveSession(staff, pathname) {
  const [live, setLive] = useState(null);
  useEffect(() => {
    if (!staff) return;
    api.session().then((overview) => setLive(overview.active)).catch(() => setLive(null));
  }, [staff, pathname]);
  return live;
}

function FocusBar() {
  return (
    // Frosted so content scrolling under the sticky bar stays hidden.
    <header className="sticky top-0 z-30 bg-canvas/70 px-3 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4">
        <Link to="/" aria-label="EpiWork home"><Logo /></Link>
        <ThemeToggle />
      </div>
    </header>
  );
}

export default function AppShell({ user, children }) {
  const { pathname } = useLocation();
  const staff = isStaff(user);
  const live = useLiveSession(staff, pathname);
  const focus = FOCUS_ROUTES[staff ? 'admin' : 'student'].some((pattern) => matchPath(pattern, pathname));
  const accentHex = ACCENTS.find((accent) => accent.name === user?.accentColor)?.hex ?? ACCENTS[0].hex;

  if (focus) {
    return (
      <div className="relative isolate min-h-dvh pb-3 sm:pb-6">
        <AnimatedBackground accentHex={accentHex} />
        <FocusBar />
        <div className="px-3 sm:px-6">
          <main className="mx-auto max-w-[1440px] rounded-shell bg-canvas p-4 shadow-e2 ring-1 ring-hairline sm:p-6">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col gap-3 p-3 lg:flex-row">
      <AnimatedBackground accentHex={accentHex} />
      <Sidebar user={user} live={live} />
      <div className="flex min-w-0 flex-1 flex-col rounded-shell bg-canvas shadow-e2 ring-1 ring-hairline">
        <div className="hidden h-14 items-center justify-end gap-2 px-6 lg:flex">
          <ThemeToggle />
        </div>
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 pt-6 pb-10 sm:px-6 lg:px-8 lg:pt-0">{children}</main>
      </div>
    </div>
  );
}
