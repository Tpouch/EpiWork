import { Badge } from '../ui/badge';
import { ROLE_LABELS } from '@/lib/roles';

const ROLE_VARIANTS = { admin: 'neutral', teacher: 'review', student: 'info' };

export default function RoleBadge({ role }) {
  return (
    <Badge variant={ROLE_VARIANTS[role]} dot>
      {ROLE_LABELS[role]}
    </Badge>
  );
}
