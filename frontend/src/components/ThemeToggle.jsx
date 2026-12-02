import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { currentTheme, setTheme as applyTheme } from '../lib/theme';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme);
  const isDark = theme === 'dark';

  function toggle() {
    const next = isDark ? 'light' : 'dark';
    applyTheme(next);
    setTheme(next);
  }

  const Icon = isDark ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Light theme' : 'Dark theme'}
      className="grid size-10 cursor-pointer place-items-center rounded-pill bg-surface text-ink ring-1 ring-inset ring-line hover:bg-hover"
    >
      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
