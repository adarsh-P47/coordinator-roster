export function getBackupSuggestions({
  conflict,
  employees = [],
  assignments = [],
  pods = [],
  rosterEntries = [],
}) {
  if (!conflict) return [];
  const suggestions = [];
  const employeeMap = new Map(employees.map((employee) => [employee.id, employee]));

  const assignedEmployees = assignments
    .filter((assignment) => assignment.process === conflict.process && assignment.brand === conflict.brand)
    .map((assignment) => assignment.employee);
  const processCandidates = new Set(assignedEmployees);

  employees.forEach((employee) => {
    if (processCandidates.has(employee.id)) return;
    const entry = rosterEntries.find((item) => item.employee === employee.id && item.date === conflict.date);
    if (!entry || entry.status !== 'working') return;

    const otherPod = employees.find((item) => item.id === employee.id)?.pod;
    const affectedPod = employees.find((item) => assignedEmployees.includes(item.id))?.pod;
    const samePod = affectedPod && otherPod === affectedPod;
    suggestions.push({
      id: `backup-${conflict.date}-${employee.id}`,
      type: 'backup',
      employee: employee.id,
      employeeName: employeeMap.get(employee.id)?.name || employee.id,
      date: conflict.date,
      action: 'Assign backup',
      reason: samePod
        ? `${employeeMap.get(employee.id)?.name || employee.id} is free and belongs to the same pod.`
        : `${employeeMap.get(employee.id)?.name || employee.id} is free and available from another pod.`,
      samePod,
    });
  });

  rosterEntries
    .filter((entry) => entry.date === conflict.date && entry.status === 'weekly_off')
    .filter((entry) => {
      const employee = employeeMap.get(entry.employee);
      return employee && pods.some((pod) => pod.id === employee.pod);
    })
    .forEach((entry) => {
      const employee = employeeMap.get(entry.employee);
      suggestions.push({
        id: `shift-off-${conflict.date}-${entry.employee}`,
        type: 'shift-weekly-off',
        employee: entry.employee,
        employeeName: employee?.name || entry.employee,
        date: conflict.date,
        action: 'Shift weekly off',
        reason: `Shift ${employee?.name || entry.employee}'s weekly off to restore required coverage; verify minimum staffing afterward.`,
        samePod: false,
      });
    });

  return suggestions.sort((a, b) => Number(b.samePod) - Number(a.samePod));
}

export function applyBackupSuggestion(rosterEntries, suggestion) {
  if (!suggestion) return rosterEntries;
  return rosterEntries.map((entry) => {
    if (suggestion.type === 'backup' && entry.employee === suggestion.employee && entry.date === suggestion.date) {
      return { ...entry, status: 'working' };
    }
    if (suggestion.type === 'shift-weekly-off' && entry.employee === suggestion.employee && entry.date === suggestion.date) {
      return { ...entry, status: 'working' };
    }
    return entry;
  });
}
