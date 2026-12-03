import { Segmented } from '../ui/segmented';
import { ROLE_LABELS } from '@/lib/roles';

// counts is optional: { all, admin, teacher, student }.
export default function RoleFilter({ value, onChange, counts }) {
  const options = [
    { value: 'all', label: 'Everyone', count: counts?.all },
    { value: 'admin', label: `${ROLE_LABELS.admin}s`, count: counts?.admin },
    { value: 'teacher', label: `${ROLE_LABELS.teacher}s`, count: counts?.teacher },
    { value: 'student', label: `${ROLE_LABELS.student}s`, count: counts?.student },
  ];
  return <Segmented label="Filter by role" options={options} value={value} onChange={onChange} />;
}
