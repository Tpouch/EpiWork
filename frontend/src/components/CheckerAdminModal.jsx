import { useEffect, useState } from 'react';
import Modal from './Modal';
import CopyButton from './CopyButton';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { formatTime } from '@/lib/formatTime';
import { api } from '../api';

function StudentsList({ students }) {
  if (students.length === 0) return <p className="text-sm text-ink-3">Nobody joined this workshop yet.</p>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-field ring-1 ring-line">
      {students.map((student) => (
        <li key={student.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
          <span className="min-w-0 truncate">{student.name} <span className="text-ink-3">{student.email}</span></span>
          {student.configuredAt
            ? <Badge variant="done" dot>Configured at <span className="font-mono">{formatTime(student.configuredAt)}</span></Badge>
            : <Badge variant="neutral">Not configured</Badge>}
        </li>
      ))}
    </ul>
  );
}

function Result({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-field bg-sunken py-1.5 pr-1.5 pl-3.5">
      <span className="eyebrow shrink-0">{label}</span>
      <code className="min-w-0 break-all font-mono text-sm">{value}</code>
      <CopyButton text={value} />
    </div>
  );
}

function ToolForm({ slug }) {
  const [login, setLogin] = useState('');
  const [exo, setExo] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function generate(event) {
    event.preventDefault();
    setError('');
    try {
      setResult(await api.checkerTool({ slug, login: login.trim(), exo: exo.trim() }));
    } catch (err) {
      setResult(null);
      setError(err.message);
    }
  }

  return (
    <form onSubmit={generate} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem_auto] sm:items-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tool-login">Student email</Label>
          <Input id="tool-login" type="email" value={login} onChange={(e) => setLogin(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tool-exo">Exercise (optional)</Label>
          <Input id="tool-exo" value={exo} placeholder="02" onChange={(e) => setExo(e.target.value)} />
        </div>
        <Button type="submit" className="h-11" disabled={!login.trim()}>Generate</Button>
      </div>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {result && (
        <div className="flex flex-col gap-1.5">
          <Result label="Identification" value={result.id} />
          <Result label="Pairing" value={result.pair} />
          {result.flag && <Result label="Flag" value={result.flag} />}
        </div>
      )}
    </form>
  );
}

export default function CheckerAdminModal({ workshop, onClose }) {
  const [students, setStudents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.workshopChecker(workshop.id).then(setStudents).catch((err) => setError(err.message));
  }, [workshop.id]);

  return (
    <Modal open onClose={onClose} eyebrow={workshop.title} title="Checker" size="wide">
      <div className="flex flex-col gap-7">
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-semibold">Codes and flags of a student</h3>
            <p className="text-xs text-ink-3">For support or tests. Workshop slug: <code className="font-mono text-ink-2">{workshop.slug}</code></p>
          </div>
          <ToolForm slug={workshop.slug} />
        </section>
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold">Workstations</h3>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          {!error && !students && <p className="text-sm text-ink-3">Loading...</p>}
          {students && <StudentsList students={students} />}
        </section>
      </div>
    </Modal>
  );
}
