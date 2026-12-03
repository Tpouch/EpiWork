import PageHeader from '../components/PageHeader';
import RoleBadge from '../components/accounts/RoleBadge';
import ProfileForm from '../components/account/ProfileForm';
import ChangePasswordForm from '../components/account/ChangePasswordForm';
import AppearanceCard from '../components/account/AppearanceCard';
import { isAdmin } from '../lib/roles';

export default function Account({ user, onUserChange }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Account" title={user.name}>
        <RoleBadge role={user.role} />
      </PageHeader>
      <div className="flex max-w-2xl flex-col gap-5">
        <ProfileForm user={user} onSaved={onUserChange} />
        <AppearanceCard user={user} onSaved={onUserChange} />
        {isAdmin(user) && <ChangePasswordForm />}
      </div>
    </div>
  );
}
