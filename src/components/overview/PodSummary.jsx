import { UsersRound } from 'lucide-react';
import Card from '../ui/Card';

export default function PodSummary({ pods = [], employees = [], conflicts = [] }) {
  const employeeMap = new Map(employees.map((employee) => [employee.id, employee]));

  return (
    <Card title="Pod summary" className="flex h-full flex-col justify-between">
      <div className="flex-1 space-y-1 p-3">
        {pods.map((pod) => {
          const members = employees.filter((employee) => employee.pod === pod.id);
          const conflictCount = conflicts.filter((conflict) =>
            conflict.affectedEmployees?.some((employeeId) => employeeMap.get(employeeId)?.pod === pod.id),
          ).length;
          return (
            <div key={pod.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-hover">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-active text-link"><UsersRound size={17} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{pod.name}</p>
                <p className="truncate text-xs text-text-muted">Lead: {employeeMap.get(pod.lead)?.name || 'Unassigned'} · {members.length} members</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-bold ${conflictCount ? 'bg-warning-bg text-warning-text' : 'bg-working-bg text-working-text'}`}>
                {conflictCount} issues
              </span>
            </div>
          );
        })}
        {pods.length === 0 && <p className="p-4 text-center text-sm text-text-muted">No pods configured.</p>}
      </div>
    </Card>
  );
}
