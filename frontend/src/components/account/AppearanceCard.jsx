import { useState } from 'react';
import { Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { cn } from '@/lib/utils';
import SavedNote from './SavedNote';
import { api } from '../../api';
import { ACCENTS, applyAccent } from '../../lib/accent';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function AppearanceCard({ user, onSaved }) {
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAsyncAction(async (name) => {
    setSaved(false);
    applyAccent(name);
    try {
      onSaved(await api.updateAppearance(name));
      setSaved(true);
    } catch (err) {
      applyAccent(user.accentColor);
      throw err;
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Appearance</CardTitle>
        <CardDescription id="accent-help">Accent color (buttons, active menu, highlights)</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <fieldset aria-labelledby="accent-help" className="flex flex-wrap gap-4">
          {ACCENTS.map((accent) => {
            const selected = (user.accentColor ?? 'lime') === accent.name;
            return (
              <div key={accent.name} className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={accent.label}
                  disabled={busy}
                  onClick={() => run(accent.name)}
                  style={{ backgroundColor: accent.hex }}
                  className={cn(
                    'grid size-9 cursor-pointer place-items-center rounded-full text-on-brand transition-shadow duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:cursor-wait',
                    selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : 'ring-1 ring-inset ring-hairline',
                  )}
                >
                  {selected && <Check className="size-4" strokeWidth={2} aria-hidden="true" />}
                </button>
                <span className={cn('text-[11px]', selected ? 'font-medium text-ink' : 'text-ink-3')}>{accent.label}</span>
              </div>
            );
          })}
        </fieldset>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {saved && <SavedNote>Saved</SavedNote>}
      </CardContent>
    </Card>
  );
}
