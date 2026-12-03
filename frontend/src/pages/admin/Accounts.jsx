import { useEffect, useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import AccountsTable from '../../components/accounts/AccountsTable';
import RoleFilter from '../../components/accounts/RoleFilter';
import NewAdminModal from '../../components/accounts/NewAdminModal';
import NewTeacherModal from '../../components/accounts/NewTeacherModal';
import ChangeRoleModal from '../../components/accounts/ChangeRoleModal';
import ResetPasswordModal from '../../components/accounts/ResetPasswordModal';
import DeleteAccountModal from '../../components/accounts/DeleteAccountModal';
import { api, currentUser } from '../../api';
import EmptyState from '../../components/EmptyState';

function matches(account, query, role) {
  if (role !== 'all' && account.role !== role) return false;
  const needle = query.trim().toLowerCase();
  return !needle || `${account.name} ${account.email ?? ''}`.toLowerCase().includes(needle);
}

function roleCounts(accounts) {
  if (!accounts) return undefined;
  const count = (role) => accounts.filter((a) => a.role === role).length;
  return { all: accounts.length, admin: count('admin'), teacher: count('teacher'), student: count('student') };
}

function NoMatch({ onClear }) {
  return (
    <EmptyState
      icon={Search}
      title="No account matches these filters"
      text="Try another name, email or role."
      action={
        <Button variant="secondary" size="sm" onClick={onClear}>Clear filters</Button>
      }
    />
  );
}

export default function Accounts() {
  const [accounts, setAccounts] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [dialog, setDialog] = useState(null);
  const meId = currentUser()?.id;

  function reload() {
    api
      .listAccounts()
      .then((list) => {
        setAccounts(list);
        setError('');
      })
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    reload();
  }, []);

  function closeDialog(changed) {
    setDialog(null);
    if (changed) reload();
  }

  function clearFilters() {
    setQuery('');
    setRole('all');
  }

  const visible = accounts?.filter((account) => matches(account, query, role)) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Manage"
        title="Accounts"
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setDialog({ kind: 'teacher' })}>
              <UserPlus aria-hidden="true" />
              Add teacher
            </Button>
            <Button onClick={() => setDialog({ kind: 'new' })}>
              <UserPlus aria-hidden="true" />
              New admin
            </Button>
          </div>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RoleFilter value={role} onChange={setRole} counts={roleCounts(accounts)} />
        <div className="relative w-full sm:w-80">
          <Search aria-hidden="true" strokeWidth={1.5} className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" />
          <Input
            aria-label="Search accounts"
            placeholder="Search name or email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 rounded-pill pl-10 text-sm"
          />
        </div>
      </div>
      {error && <p role="alert" className="rounded-field bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      {!accounts && !error && <p className="text-sm text-ink-3">Loading...</p>}
      {accounts && visible.length === 0 && <NoMatch onClear={clearFilters} />}
      {visible.length > 0 && (
        <div className="flex flex-col gap-3">
          <AccountsTable
            accounts={visible}
            meId={meId}
            onReset={(account) => setDialog({ kind: 'reset', account })}
            onChangeRole={(account) => setDialog({ kind: 'role', account })}
            onDelete={(account) => setDialog({ kind: 'delete', account })}
          />
          <p className="px-1 text-xs text-ink-3">
            Students sign in with Microsoft. Teachers are added here. The base admin can&apos;t be deleted.
          </p>
        </div>
      )}
      {dialog?.kind === 'new' && <NewAdminModal onClose={closeDialog} />}
      {dialog?.kind === 'teacher' && <NewTeacherModal onClose={closeDialog} />}
      {dialog?.kind === 'role' && <ChangeRoleModal account={dialog.account} onClose={closeDialog} />}
      {dialog?.kind === 'reset' && <ResetPasswordModal account={dialog.account} onClose={closeDialog} />}
      {dialog?.kind === 'delete' && <DeleteAccountModal account={dialog.account} onClose={closeDialog} />}
    </div>
  );
}
