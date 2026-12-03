import { AnimatePresence, motion } from 'framer-motion';
import StatusCell from './StatusCell';

export default function RosterGrid({ employees = [], days = [], entries = [], onEdit, sticky = true, conflicts = [] }) {
  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const conflictFor = (employeeId, date) => conflicts.filter(
    (conflict) => conflict.date === date && conflict.affectedEmployees?.includes(employeeId),
  );
  return (
    <div className="overflow-x-auto">
      <table className="border-separate border-spacing-1">
        <thead>
          <tr>
            <th className={`z-20 min-w-44 border-b border-border bg-card px-2 py-2 text-left text-xs text-text-muted ${sticky?'sticky left-0':''}`}>Employee</th>
            {days.map((day) => (
              <th
                key={day}
                id={`roster-date-${day}`}
                title={new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date(`${day}T00:00:00`))}
                className={`min-w-12 border-b border-border px-1 py-2 text-center text-xs text-text-muted ${sticky?'sticky top-0 z-10 bg-card':''} ${day===todayString?'!bg-active !text-link':([0,6].includes(new Date(`${day}T00:00:00`).getDay())?'bg-hover':'')}`}
              >
                {day.slice(-2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <AnimatePresence initial={false}>
            {employees.map((employee) => (
            <motion.tr
              key={employee.id}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <th className={`z-10 min-w-44 bg-card px-2 py-1 text-left text-xs font-semibold ${sticky?'sticky left-0':''}`}>{employee.name}</th>
              {days.map((day) => {
                const entry = entries.find((item) => item.employee === employee.id && item.date === day);
                const cellConflicts = conflictFor(employee.id, day);
                const date = new Date(`${day}T00:00:00`);
                const weekend = [0, 6].includes(date.getDay());
                return (
                  <td key={day} className={`p-0 ${day===todayString?'bg-active/40':weekend?'bg-hover/45':''}`}>
                    <StatusCell
                      status={entry?.status || 'working'}
                      hasConflict={cellConflicts.length > 0}
                      title={`${employee.name} · ${day} · ${entry?.status || 'working'}${cellConflicts.length ? ` · ${cellConflicts.map((conflict) => conflict.reason).join(' ')}` : ''}`}
                      onClick={() => onEdit?.(employee, day, entry?.status || 'working')}
                    />
                  </td>
                );
              })}
            </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  );
}
