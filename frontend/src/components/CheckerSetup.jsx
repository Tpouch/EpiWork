import { useEffect, useState } from 'react';
import { Terminal } from 'lucide-react';
import Modal from './Modal';
import CopyButton from './CopyButton';
import { Button } from './ui/button';
import { api } from '../api';

function SetupModal({ pair, onClose }) {
  return (
    <Modal open onClose={onClose} title="Set up your checker">
      <div className="flex flex-col gap-5">
        <p className="text-[15px] leading-relaxed text-ink-2">
          Add this pairing code to your GitHub repository once, as the{' '}
          <code className="rounded-[6px] bg-sunken px-1.5 py-0.5 font-mono text-[0.85em] text-ink">CHECKER_KEY</code>{' '}
          secret, in <strong className="font-semibold text-ink">Settings &gt; Secrets and variables &gt; Actions</strong>.
          The <strong className="font-semibold text-ink">Check</strong> workflow uses it to give you the flag to paste here.
        </p>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Your pairing code</p>
          <div className="flex items-center justify-between gap-3 rounded-field bg-sunken py-2 pr-2 pl-4">
            <code className="min-w-0 break-all font-mono text-sm">{pair}</code>
            <CopyButton text={pair} />
          </div>
        </div>
        <p className="text-xs text-ink-3">This code is personal: do not share it.</p>
      </div>
    </Modal>
  );
}

// Renders nothing when the workshop has no checker (the backend answers 404).
export default function CheckerSetup({ workshopId }) {
  const [setup, setSetup] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.myChecker(workshopId).then(setSetup).catch(() => setSetup(null));
  }, [workshopId]);

  if (!setup) return null;
  return (
    <>
      <Button variant={setup.configuredAt ? 'secondary' : 'default'} onClick={() => setOpen(true)}>
        <Terminal aria-hidden="true" />
        {setup.configuredAt ? 'Checker' : 'Set up your checker'}
      </Button>
      {open && <SetupModal pair={setup.pair} onClose={() => setOpen(false)} />}
    </>
  );
}
