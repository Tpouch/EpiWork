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

// Peeks from the bottom-right edge; slides in on hover or focus and back out 12s after.
function PeekingThemeToggle() {
  return (
    <div className="fixed right-0 bottom-6 z-40 translate-x-6 py-1.5 pl-1.5 transition-transform delay-[12s] duration-300 ease-out hover:-translate-x-4 hover:delay-0 focus-within:-translate-x-4 focus-within:delay-0 motion-reduce:transition-none">
      <ThemeToggle className="shadow-e2" />
    </div>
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
      <div className="relative isolate min-h-dvh p-3">
        <AnimatedBackground accentHex={accentHex} />
        <div className="min-h-[calc(100dvh-1.5rem)] rounded-shell bg-canvas p-4 shadow-e2 ring-1 ring-hairline sm:p-6">
          <Link to="/" aria-label="EpiWork home" className="mb-4 inline-flex"><Logo /></Link>
          <main>{children}</main>
        </div>
        <PeekingThemeToggle />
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
