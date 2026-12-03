import Modal from '../Modal';
import { Button } from '../ui/button';
import { api } from '../../api';
import { useAsyncAction } from '../../lib/useAsyncAction';

export default function ChangeRoleModal({ account, onClose }) {
  const target = account.role === 'teacher' ? 'student' : 'teacher';
  const { busy, error, run } = useAsyncAction(async () => {
    await api.changeRole(account.id, target);
    onClose(true);
  });

  return (
    <Modal open onClose={() => onClose(false)} eyebrow="Manage · Accounts" title={`Make ${account.name} a ${target}?`}>
      <div className="flex flex-col gap-4">
        <p className="text-[15px] text-ink-2">They will be signed out so the new rights apply.</p>
        {account.role === 'admin' && (
          <p className="text-[15px] text-ink-2">
            There is no way back to admin from here, and they will need an Epitech Microsoft account to sign in.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => onClose(false)}>Cancel</Button>
          <Button type="button" disabled={busy} onClick={() => run()}>
            {busy ? 'Saving...' : `Make ${target}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
