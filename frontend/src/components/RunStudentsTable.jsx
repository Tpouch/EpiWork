import { StarDisplay } from './StarRating';
import { Badge } from './ui/badge';

function Reached({ reached }) {
  if (reached.finished) return <Badge variant="done" dot>Finished</Badge>;
  if (!reached.number) return <span className="text-xs text-ink-3">No steps</span>;
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm text-ink-2">
      <span className="shrink-0 font-mono text-xs text-ink-3">Step {reached.number}</span>
      <span className="truncate">{reached.title}</span>
    </span>
  );
}

export default function RunStudentsTable({ students }) {
  if (students.length === 0) {
    return <p className="rounded-card bg-surface p-5 text-sm text-ink-3 ring-1 ring-line">Nobody joined this session.</p>;
  }
  return (
    <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-sunken">
            <tr>
              <th scope="col" className="eyebrow px-5 py-3">Student</th>
              <th scope="col" className="eyebrow px-5 py-3">Reached</th>
              <th scope="col" className="eyebrow px-5 py-3">Rating</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className="border-t border-line">
                <td className="px-5 py-3 font-medium">{student.name}</td>
                <td className="max-w-64 px-5 py-3"><Reached reached={student.reached} /></td>
                <td className="px-5 py-3 text-ink">
                  {student.rating ? <StarDisplay value={student.rating} /> : <span className="text-xs text-ink-3">none</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
