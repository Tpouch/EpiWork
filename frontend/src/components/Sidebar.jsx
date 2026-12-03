import { Link, NavLink } from 'react-router-dom';
import { History, House, KeyRound, LayoutGrid, LogOut, Play, Radio, Users } from 'lucide-react';
import { api } from '../api';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import { ButtonNub, buttonVariants } from './ui/button';
import { cn } from '@/lib/utils';
import { initials } from '@/lib/initials';
import { isAdmin, isStaff, ROLE_LABELS } from '@/lib/roles';

const STAFF_NAV = [
  { items: [{ to: '/', label: 'Overview', icon: House, end: true }] },
  {
    title: 'Teach',
    items: [
      { to: '/teach', label: 'Live session', icon: Radio, live: true },
      { to: '/history', label: 'History', icon: History },
    ],
  },
  { title: 'Create', items: [{ to: '/workshops', label: 'Workshops', icon: LayoutGrid }] },
];

const ADMIN_ONLY_NAV = [{ title: 'Manage', items: [{ to: '/accounts', label: 'Accounts', icon: Users }] }];

const STUDENT_NAV = [
  {
    items: [
      { to: '/', label: 'Home', icon: House, end: true },
      { to: '/my-workshops', label: 'My workshops', icon: LayoutGrid },
    ],
  },
];

async function logout() {
  await api.logout();
  globalThis.location.assign('/login');
}

function navItemClass({ isActive }) {
  return cn(
    'flex h-10 items-center gap-3 rounded-[14px] px-3 text-sm font-medium transition-colors duration-150',
    isActive ? 'bg-inverse text-on-inverse' : 'text-ink-2 hover:bg-hover hover:text-ink',
  );
}

function NavGroups({ groups, live }) {
  return groups.map((group) => (
    <div key={group.title ?? 'main'} className="flex flex-col gap-1">
      {group.title && <p className="eyebrow px-3 pt-3 pb-1">{group.title}</p>}
      {group.items.map(({ to, label, icon: Icon, end, live: showsLive }) => (
        <NavLink key={to} to={to} end={end} className={navItemClass}>
          <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
          <span className="flex-1">{label}</span>
          {showsLive && live && (
            <span className="rounded-pill bg-brand px-2 py-0.5 font-mono text-[11px] text-on-brand">
              {live.participantCount}
              <span className="sr-only"> students live</span>
            </span>
          )}
        </NavLink>
      ))}
    </div>
  ));
}

function LiveWidget({ live }) {
  return (
    <div className="dark flex flex-col gap-3 rounded-[20px] bg-surface p-4 text-ink ring-1 ring-hairline">
      <p className="flex items-center gap-2 text-xs font-medium">
        <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
        Live now
      </p>
      <p className="text-sm font-semibold leading-snug">{live.title}</p>
      <p className="font-mono text-sm tracking-[0.2em]">{live.joinCode}</p>
      <Link to="/teach" className={cn(buttonVariants({ variant: 'accent', size: 'xs' }), 'self-start pr-1')}>
        Open cockpit
        <ButtonNub className="size-6" />
      </Link>
    </div>
  );
}

function UserCard({ user }) {
  return (
    <div className="flex items-center gap-2 rounded-[18px] bg-sunken p-2">
      <NavLink to="/account" className="flex min-w-0 flex-1 items-center gap-3 rounded-[12px] p-1 hover:bg-hover">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface text-xs font-semibold">
          {initials(user?.name)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{user?.name}</span>
          <span className="text-xs text-ink-3">{ROLE_LABELS[user?.role]}</span>
        </span>
      </NavLink>
      <button
        type="button"
        onClick={logout}
        aria-label="Log out"
        title="Log out"
        className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill text-ink-2 hover:bg-hover hover:text-ink"
      >
        <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
}


export default function Sidebar({ user, live }) {
  const staff = isStaff(user);
  const navGroups = staff ? [...STAFF_NAV, ...(isAdmin(user) ? ADMIN_ONLY_NAV : [])] : STUDENT_NAV;
  const cta = staff
    ? { to: '/teach', label: 'Launch workshop', icon: Play }
    : { to: '/', label: 'Join with a code', icon: KeyRound };
  const CtaIcon = cta.icon;

  return (
    <aside className="flex flex-col gap-5 rounded-shell bg-surface p-4 lg:sticky lg:top-3 lg:h-[calc(100dvh-24px)] lg:w-[248px] lg:shrink-0">
      <div className="flex items-center justify-between px-1 pt-1">
        <Link to="/" aria-label="EpiWork home"><Logo /></Link>
        <div className="lg:hidden"><ThemeToggle /></div>
      </div>
      <Link to={cta.to} className={cn(buttonVariants({ variant: 'accent' }), 'w-full')}>
        <CtaIcon aria-hidden="true" />
        {cta.label}
      </Link>
      <nav aria-label="Main" className="flex flex-col gap-1">
        <NavGroups groups={navGroups} live={live} />
      </nav>
      <div className="mt-auto flex flex-col gap-3">
        {staff && live && <LiveWidget live={live} />}
        <UserCard user={user} />
      </div>
    </aside>
  );
}
