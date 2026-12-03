import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import Card from '../ui/Card';

export default function ConflictPanel({ conflicts = [], employees = [], onJump }) {
  const [expandedPreferences, setExpandedPreferences] = useState(false);
  const employeeNames = useMemo(() => new Map(employees.map((employee) => [employee.id, employee.name])), [employees]);
  const sorted = useMemo(() => [...conflicts].sort((a, b) =>
    a.severity !== b.severity ? (a.severity === 'error' ? -1 : 1) : a.date.localeCompare(b.date),
  ), [conflicts]);
  const groups = useMemo(() => {
    const map = new Map();
    sorted.forEach((conflict) => {
      const key = conflict.groupKey || `${conflict.date}|${conflict.brand}|${conflict.process}`;
      if (!map.has(key)) map.set(key, { key, conflicts: [] });
      map.get(key).conflicts.push(conflict);
    });
    return [...map.values()];
  }, [sorted]);

  const preferenceGroups = groups.filter((group) => group.conflicts.every((item) => item.severity === 'warning' && item.type === 'preference'));
  const missingGroups = groups.filter((group) => group.conflicts.every((item) => item.type === 'missing-weekly-off'));
  const otherGroups = groups.filter((group) => !preferenceGroups.includes(group) && !missingGroups.includes(group));
  const missingByEmployee = new Map();
  missingGroups.forEach((group) => {
    const employeeId = group.conflicts[0].affectedEmployees[0];
    if (!missingByEmployee.has(employeeId)) missingByEmployee.set(employeeId, []);
    missingByEmployee.get(employeeId).push(group);
  });

  const renderGroup = (group) => (
    <button
      type="button"
      key={group.key}
      onClick={() => onJump?.(group.conflicts[0])}
      className="block w-full rounded-lg border border-border px-3 py-3 text-left hover:bg-hover"
    >
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${group.conflicts.some((item) => item.severity === 'error') ? 'bg-error-text' : 'bg-warning-text'}`} />
        <span className="text-sm font-bold">{group.conflicts[0].date}</span>
        <span className="text-xs text-text-muted">{group.conflicts[0].brand}</span>
      </div>
      <div className="mt-2 space-y-1">
        {group.conflicts.map((item) => (
          <p key={item.id} className="text-xs leading-5 text-text-muted">{item.reason}</p>
        ))}
      </div>
    </button>
  );

  return (
    <Card title={`Conflicts (${conflicts.length})`} className="h-fit">
      <div className="space-y-2 p-4">
        {otherGroups.map(renderGroup)}
        {missingByEmployee.size > 0 && (
          <div className="space-y-2">
            {[...missingByEmployee.entries()].map(([employeeId, employeeGroups]) => (
              <details key={employeeId} className="rounded-lg border border-border">
                <summary className="cursor-pointer px-3 py-3 text-sm font-bold">
                  {employeeNames.get(employeeId) || employeeId} · Missing weekly off ({employeeGroups.length} week{employeeGroups.length === 1 ? '' : 's'})
                </summary>
                <div className="space-y-2 border-t border-border p-2">{employeeGroups.map(renderGroup)}</div>
              </details>
            ))}
          </div>
        )}
        {preferenceGroups.length > 0 && (
          <div className="rounded-lg border border-border">
            <button type="button" onClick={() => setExpandedPreferences((value) => !value)} className="flex w-full items-center justify-between px-3 py-3 text-sm font-bold">
              Preference warnings ({preferenceGroups.length})
              <ChevronDown size={16} className={expandedPreferences ? 'rotate-180' : ''} />
            </button>
            <AnimatePresence initial={false}>
              {expandedPreferences && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2 border-t border-border p-2">
                    {preferenceGroups.map((group) => (
                      <motion.div
                        key={group.key}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                      >
                        {renderGroup(group)}
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
        {groups.length === 0 && <p className="py-6 text-center text-sm text-text-muted">No conflicts detected.</p>}
      </div>
    </Card>
  );
}
