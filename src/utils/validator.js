import { getDaysInMonth, getWeekGroups, isCoverageRequired, isFullWeekInMonth } from './calendar.js';

function issue(severity, date, brand, process, affectedEmployees, reason, type = 'coverage') {
  return {
    id: `${type}-${date}-${brand}-${process}-${affectedEmployees.join('-')}`,
    groupKey: `${date}|${brand}|${process}`,
    severity,
    date,
    brand,
    process,
    affectedEmployees,
    reason,
    type,
  };
}

// The validator is deliberately independent of the generator. It checks the
// persisted or manually edited roster so visual edits receive the same rules.
export function validateRoster({
  month,
  employees = [],
  brands = [],
  processes = [],
  assignments = [],
  coverageRules = [],
  holidays = [],
  leaves = [],
  compOffs = [],
  rosterEntries = [],
}) {
  const issues = [];
  const employeeMap = new Map(employees.map((employee) => [employee.id, employee]));
  const processMap = new Map(processes.map((process) => [process.id, process]));
  const brandMap = new Map(brands.map((brand) => [brand.id, brand]));

  const entryByEmployeeDate = new Map();
  rosterEntries.forEach((entry) => {
    entryByEmployeeDate.set(`${entry.employee}|${entry.date}`, entry);
  });

  // Approved leaves and manual comp-offs are always unavailable for coverage.
  const unavailableByEmployeeDate = new Map();
  leaves
    .filter((leave) => leave.status === 'approved')
    .forEach((leave) => unavailableByEmployeeDate.set(`${leave.employee}|${leave.date}`, 'leave'));
  compOffs.forEach((compOff) => unavailableByEmployeeDate.set(`${compOff.employee}|${compOff.date}`, 'comp_off'));

  for (const date of getDaysInMonth(month)) {
    const employeeProcessCount = new Map();

    rosterEntries
      .filter((entry) => entry.date === date)
      .forEach((entry) => {
        if (!['working', 'weekly_off', 'public_holiday', 'leave', 'comp_off'].includes(entry.status)) return;
        const employeeAssignments = assignments.filter((assignment) => assignment.employee === entry.employee);
        if (entry.status !== 'working') return;

        employeeAssignments.forEach((assignment) => {
          const key = `${assignment.employee}|${assignment.process}`;
          employeeProcessCount.set(key, (employeeProcessCount.get(key) || 0) + 1);
        });
      });

    // Mandatory rule: an employee cannot be placed in more than one process
    // or brand as an active working assignment on the same date.
    const workingEntries = rosterEntries.filter((entry) => entry.date === date && entry.status === 'working');
    const employeeWorkingCounts = new Map();
    workingEntries.forEach((entry) => {
      const assignedBrands = new Set(
        assignments.filter((assignment) => assignment.employee === entry.employee).map((assignment) => assignment.brand),
      );
      if (assignedBrands.size > 1) employeeWorkingCounts.set(entry.employee, assignedBrands.size);
    });

    employeeWorkingCounts.forEach((brandCount, employeeId) => {
      if (brandCount > 1) {
        const employee = employeeMap.get(employeeId);
        issues.push(issue(
          'error',
          date,
          'Multiple brands',
          'Multiple processes',
          [employeeId],
          `${employee?.name || employeeId} is assigned across ${brandCount} brands on this date.`,
          'double-booking',
        ));
      }
    });

    coverageRules.forEach((rule) => {
      if (!isCoverageRequired(rule, date, holidays)) return;
      const process = processMap.get(rule.process);
      const brand = brandMap.get(rule.brand);
      const required = Math.max(0, Number(rule.min_staff) || 0);
      const assigned = assignments.filter(
        (assignment) => assignment.brand === rule.brand && assignment.process === rule.process,
      );
      const available = assigned.filter((assignment) => {
        const entry = entryByEmployeeDate.get(`${assignment.employee}|${date}`);
        return entry?.status === 'working' ||
          (rule.calendar_type === '365_days' && entry?.status === 'public_holiday');
      });

      if (available.length === 0) {
        issues.push(issue(
          'error',
          date,
          rule.brand,
          rule.process,
          assigned.map((assignment) => assignment.employee),
          `No coverage for ${process?.name || rule.process} at ${brand?.name || rule.brand}; ${required} staff required.`,
          'no-coverage',
        ));
      } else if (available.length < required) {
        issues.push(issue(
          'error',
          date,
          rule.brand,
          rule.process,
          available.map((assignment) => assignment.employee),
          `Understaffed for ${process?.name || rule.process}: ${available.length} available, ${required} required.`,
          'understaffing',
        ));
      }

      assigned.forEach((assignment) => {
        const entry = entryByEmployeeDate.get(`${assignment.employee}|${date}`);
        const unavailableReason = unavailableByEmployeeDate.get(`${assignment.employee}|${date}`);
        if (unavailableReason === 'leave' && (entry?.status === 'leave' || entry?.status === 'working')) {
          issues.push(issue(
            'error',
            date,
            rule.brand,
            rule.process,
            [assignment.employee],
            'Approved leave clashes with required operating coverage.',
            'leave-clash',
          ));
        }
        if (unavailableReason === 'comp_off' && entry?.status === 'comp_off') {
          issues.push(issue(
            'warning',
            date,
            rule.brand,
            rule.process,
            [assignment.employee],
            'Comp-off is set on a day that the brand/process calendar requires coverage.',
            'comp-off-clash',
          ));
        }
      });

      // Employee preferred off is a warning, not a mandatory constraint.
      assigned.forEach((assignment) => {
        const employee = employeeMap.get(assignment.employee);
        const entry = entryByEmployeeDate.get(`${assignment.employee}|${date}`);
        if (entry?.status === 'working' && employee?.preferred_weekly_off) {
          const weekday = new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
          if (weekday === employee.preferred_weekly_off) {
            issues.push(issue(
              'warning',
              date,
              rule.brand,
              rule.process,
              [assignment.employee],
              `${employee.name} is working on their preferred off day (${employee.preferred_weekly_off}).`,
              'preference',
            ));
          }
        }
      });
    });
  }

  // Full-week check: a partial month week is not penalized, but complete
  // weeks must provide the employee's configured number of weekly offs.
  getWeekGroups(month).forEach((week) => {
    if (!isFullWeekInMonth(week, month)) return;
    employees.forEach((employee) => {
      const hasAnyDayOff = rosterEntries.some(
        (entry) =>
          entry.employee === employee.id &&
          week.includes(entry.date) &&
          ['weekly_off', 'leave', 'comp_off', 'public_holiday'].includes(entry.status),
      );
      if (hasAnyDayOff) return;

      const employeeAssignments = assignments.filter((assignment) => assignment.employee === employee.id);
      const blockers = employeeAssignments
        .map((assignment) => {
          const rule = coverageRules.find(
            (candidate) =>
              candidate.brand === assignment.brand &&
              candidate.process === assignment.process,
          );
          if (!rule) return null;
          const hasSafeDay = week.some((date) => {
            if (isCoverageRequired(rule, date, holidays)) return false;
            const entry = entryByEmployeeDate.get(`${employee.id}|${date}`);
            return entry?.status !== 'leave' &&
              entry?.status !== 'comp_off' &&
              entry?.status !== 'weekly_off';
          });
          if (hasSafeDay) return null;
          return {
            brand: assignment.brand,
            process: assignment.process,
          };
        })
        .filter(Boolean);

      const weekLabel = `${week[0]} to ${week[week.length - 1]}`;
      const blockedLabel = blockers.length
        ? blockers.map((blocker) => `${brandMap.get(blocker.brand)?.name || blocker.brand} / ${processMap.get(blocker.process)?.name || blocker.process}`).join(', ')
        : 'available coverage constraints';
      issues.push(issue(
        'warning',
        week[0],
        blockers[0]?.brand || 'All brands',
        blockers[0]?.process || 'All processes',
        [employee.id],
        `${employee.name} has no weekly off, leave, comp-off, or public holiday during full week ${weekLabel}; required coverage for ${blockedLabel} leaves no safe day off.`,
        'missing-weekly-off',
      ));
    });
  });

  // Fairness is reported when an employee receives materially more off days
  // than peers in the same month.
  const offCounts = new Map();
  rosterEntries.filter((entry) => entry.status === 'weekly_off').forEach((entry) => {
    offCounts.set(entry.employee, (offCounts.get(entry.employee) || 0) + 1);
  });
  const offValues = [...offCounts.values()];
  const maximum = offValues.length ? Math.max(...offValues) : 0;
  const minimum = offValues.length ? Math.min(...offValues) : 0;
  if (maximum - minimum > 1) {
    const overworkedEmployee = [...offCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (overworkedEmployee) {
      issues.push(issue(
        'warning',
        `${month}-01`,
        'All brands',
        'All processes',
        [overworkedEmployee],
        'Weekly-off allocation is not evenly distributed across employees.',
        'fairness',
      ));
    }
  }

  return issues.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'error' ? -1 : 1;
    return a.date.localeCompare(b.date);
  });
}
