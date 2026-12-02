import { useEffect, useState } from 'react';
import { Check, Terminal } from 'lucide-react';
import Modal from './Modal';
import CopyButton from './CopyButton';
import { Button } from './ui/button';
import { api } from '../api';
import { cn } from '@/lib/utils';

const POLL_MS = 4000;
const DEFAULT_API_URL = 'https://epiwork.devgoblin.fr/api';

function CommandLine({ command }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-field bg-sunken py-2 pr-2 pl-4">
      <code className="min-w-0 break-all font-mono text-sm">{command}</code>
      <CopyButton text={command} />
    </div>
  );
}

function SetupModal({ setup, onClose }) {
  const urlPrefix = setup.apiUrl && setup.apiUrl !== DEFAULT_API_URL ? `EPIWORK_URL=${setup.apiUrl} ` : '';
  return (
    <Modal open onClose={onClose} title="Set up your checker" size="wide">
      <div className="flex flex-col gap-5">
        <p className="text-[15px] leading-relaxed text-ink-2">
          Run this once in your terminal, from your repository. It links the <code className="rounded-[6px] bg-sunken px-1.5 py-0.5 font-mono text-[0.85em] text-ink">./check</code> script to your account, so it can
          give you the flag to paste here.
        </p>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Your identification code</p>
          <CommandLine command={`${urlPrefix}./check --config ${setup.id}`} />
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Offline? Use your pairing code instead</p>
          <CommandLine command={`./check --pair ${setup.pair}`} />
        </div>
        <p
          role="status"
          className={cn(
            'flex items-center gap-2.5 rounded-field px-4 py-3 text-sm font-medium',
            setup.configuredAt ? 'bg-done-soft text-done' : 'bg-sunken text-ink-2',
          )}
        >
          {setup.configuredAt ? (
            <>
              <Check className="size-4" aria-hidden="true" />
              Your workstation is configured. You can run ./check.
            </>
          ) : (
            'Waiting for ./check --config… this page updates by itself.'
          )}
        </p>
        <p className="text-xs text-ink-3">These codes are personal: do not share them.</p>
      </div>
    </Modal>
  );
}

// Renders nothing when the workshop has no checker (the backend answers 404).
export default function CheckerSetup({ workshopId }) {
  const [setup, setSetup] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const load = () => api.myChecker(workshopId).then(setSetup).catch(() => setSetup(null));
    load();
    if (!open) return undefined;
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [workshopId, open]);

  if (!setup) return null;
  return (
    <>
      <Button variant={setup.configuredAt ? 'secondary' : 'default'} onClick={() => setOpen(true)}>
        <Terminal aria-hidden="true" />
        {setup.configuredAt ? 'Checker' : 'Set up your checker'}
      </Button>
      {open && <SetupModal setup={setup} onClose={() => setOpen(false)} />}
    </>
  );
}
