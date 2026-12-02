import { Badge } from '../ui/badge';

export default function RoleBadge({ role }) {
  return (
    <Badge variant={role === 'admin' ? 'neutral' : 'info'} dot>
      {role.charAt(0).toUpperCase() + role.slice(1)}
    </Badge>
  );
}
