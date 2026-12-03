import { Link } from 'react-router-dom';
import { KeyRound, Lock, Pencil, Repeat, Trash2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button, buttonVariants } from '../ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import RoleBadge from './RoleBadge';
import { initials } from '@/lib/initials';

const ROLE_HINTS = {
  admin: 'Can create and run workshops',
  teacher: 'Runs workshops, signs in with Microsoft',
  student: 'Signs in with Microsoft',
};


function IconAction({ label, trigger }) {
  return (
    <Tooltip>
      <TooltipTrigger render={trigger} />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function RowActions({ account, isMe, onReset, onChangeRole, onDelete }) {
  if (isMe) {
    return (
      <IconAction
        label="Edit in My account"
        trigger={
          <Link to="/account" aria-label="Edit in My account" className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}>
            <Pencil aria-hidden="true" />
          </Link>
        }
      />
    );
  }
  return (
    <>
      {account.role === 'admin' && (
        <IconAction
          label="Reset password"
          trigger={
            <Button size="icon-sm" variant="ghost" onClick={() => onReset(account)} aria-label={`Reset password for ${account.name}`}>
              <KeyRound aria-hidden="true" />
            </Button>
          }
        />
      )}
      {!account.isProtected && (
        <IconAction
          label="Change role"
          trigger={
            <Button size="icon-sm" variant="ghost" onClick={() => onChangeRole(account)} aria-label={`Change role of ${account.name}`}>
              <Repeat aria-hidden="true" />
            </Button>
          }
        />
      )}
      {!account.isProtected && (
        <IconAction
          label="Delete"
          trigger={
            <Button size="icon-sm" variant="ghost" onClick={() => onDelete(account)} aria-label={`Delete ${account.name}`} className="text-danger hover:bg-danger-soft">
              <Trash2 aria-hidden="true" />
            </Button>
          }
        />
      )}
    </>
  );
}

export default function AccountsTable({ accounts, meId, onReset, onChangeRole, onDelete }) {
  return (
    <TooltipProvider>
      <div className="overflow-x-auto rounded-card bg-surface ring-1 ring-line">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead className="bg-sunken text-left">
            <tr>
              <th scope="col" className="eyebrow px-5 py-2.5">Name</th>
              <th scope="col" className="eyebrow px-5 py-2.5">Email</th>
              <th scope="col" className="eyebrow px-5 py-2.5">Role</th>
              <th scope="col" className="px-5 py-2.5"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id} className="border-t border-line">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken text-xs font-semibold text-ink-2">
                      {initials(account.name)}
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{account.name}</span>
                        {account.id === meId && <Badge variant="brand">You</Badge>}
                        {account.isProtected && (
                          <Badge variant="neutral">
                            <Lock aria-hidden="true" />
                            Base admin
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-ink-3">{ROLE_HINTS[account.role]}</span>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-ink-2">{account.email ?? '—'}</td>
                <td className="px-5 py-3"><RoleBadge role={account.role} /></td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-1">
                    <RowActions account={account} isMe={account.id === meId} onReset={onReset} onChangeRole={onChangeRole} onDelete={onDelete} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
}
