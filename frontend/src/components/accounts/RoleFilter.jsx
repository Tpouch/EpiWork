import { Segmented } from '../ui/segmented';

// counts is optional: { all, admin, student }.
export default function RoleFilter({ value, onChange, counts }) {
  const options = [
    { value: 'all', label: 'Everyone', count: counts?.all },
    { value: 'admin', label: 'Admins', count: counts?.admin },
    { value: 'student', label: 'Students', count: counts?.student },
  ];
  return <Segmented label="Filter by role" options={options} value={value} onChange={onChange} />;
}
