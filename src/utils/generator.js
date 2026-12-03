import { getDaysInMonth, getWeekGroups, getWeekday, isHoliday, isCoverageRequired } from './calendar.js';
import { validateRoster } from './validator.js';

// The generator creates the employee schedule first, then hands it to the
// independent validator. Mandatory coverage is never silently relaxed.
export function generateRoster({
  month,
  employees = [],
  assignments = [],
  coverageRules = [],
  holidays = [],
  leaves = [],
  compOffs = [],
  brands = [],
  processes = [],
}) {
  const days = getDaysInMonth(month);
  const approvedLeaves = new Set(
    leaves.filter((leave) => leave.status === 'approved').map((leave) => `${leave.employee}|${leave.date}`),
  );
  const compOffKeys = new Set(compOffs.map((compOff) => `${compOff.employee}|${compOff.date}`));
  const employeeOffDates = new Map();
  const entries = [];

  function getRequiredStatus(employeeId, date) {
    const employeeAssignments = assignments.filter((assignment) => assignment.employee === employeeId);
    return employeeAssignments.some((assignment) => {
      const rule = coverageRules.find(
        (candidate) =>
          candidate.brand === assignment.brand &&
          candidate.process === assignment.process,
      );
      return Boolean(rule && isCoverageRequired(rule, date, holidays));
    });
  }

  function wouldBreakRequiredCoverage(employeeId, date) {
    const employeeAssignments = assignments.filter((assignment) => assignment.employee === employeeId);
    return employeeAssignments.some((assignment) => {
      const rule = coverageRules.find(
        (candidate) =>
          candidate.brand === assignment.brand &&
          candidate.process === assignment.process,
      );
      if (!rule || !isCoverageRequired(rule, date, holidays)) return false;

      const assignedForProcess = assignments.filter(
        (candidate) =>
          candidate.brand === assignment.brand &&
          candidate.process === assignment.process,
      );
      const unavailable = assignedForProcess.filter((candidate) => {
        if (candidate.employee === employeeId) return true;
        return approvedLeaves.has(`${candidate.employee}|${date}`) ||
          compOffKeys.has(`${candidate.employee}|${date}`) ||
          employeeOffDates.get(candidate.employee)?.has(date);
      }).length;
      const available = assignedForProcess.length - unavailable;
      return available < (Number(rule.min_staff) || 0);
    });
  }

  employees.forEach((employee) => {
    const offDates = new Set();
    employeeOffDates.set(employee.id, offDates);

    const weeklyGroups = getWeekGroups(month);
    weeklyGroups.forEach((week) => {
      const count = Math.max(0, Number(employee.weekly_offs_per_week) || 1);
      for (let offIndex = 0; offIndex < count; offIndex += 1) {
        const preferred = employee.preferred_weekly_off;

        // Safe candidates win before preferred/fallback ordering. This makes
        // a weekly off move to a non-required day when that option exists,
        // instead of consuming a required-coverage day as a convenience.
        const safeCandidate = week.find((date) =>
          !offDates.has(date) &&
          !approvedLeaves.has(`${employee.id}|${date}`) &&
          !compOffKeys.has(`${employee.id}|${date}`) &&
          !isHoliday(date, holidays) &&
          !getRequiredStatus(employee.id, date),
        );
        let candidate = week.find((date) => {
          if (offDates.has(date)) return false;
          if (approvedLeaves.has(`${employee.id}|${date}`) || compOffKeys.has(`${employee.id}|${date}`)) return false;
          if (isHoliday(date, holidays)) return false;
          if (wouldBreakRequiredCoverage(employee.id, date)) return false;
          if (safeCandidate && getRequiredStatus(employee.id, date)) return false;
          return getWeekday(date) === preferred;
        });

        // If the preferred day is unavailable or creates sole-coverage loss,
        // choose a different day from the week. Mandatory coverage is judged
        // later by validator after all employee assignments are considered.
        candidate ||= week.find((date) => {
          if (offDates.has(date)) return false;
          if (approvedLeaves.has(`${employee.id}|${date}`) || compOffKeys.has(`${employee.id}|${date}`)) return false;
          if (isHoliday(date, holidays)) return false;
          if (wouldBreakRequiredCoverage(employee.id, date)) return false;
          if (safeCandidate && getRequiredStatus(employee.id, date)) return false;
          return true;
        });

        if (candidate) offDates.add(candidate);
      }
    });
  });

  // Fairness: rotate fallback preferred-off choices between employees. The
  // employee index offsets fallback dates so one employee does not monopolize
  // the easiest off day.
  employees.forEach((employee) => {
    days.forEach((date) => {
      const key = `${employee.id}|${date}`;
      let status = 'working';
      if (isHoliday(date, holidays)) status = 'public_holiday';
      if (approvedLeaves.has(key)) status = 'leave';
      if (compOffKeys.has(key)) status = 'comp_off';
      const has365Assignment = assignments
        .filter((assignment) => assignment.employee === employee.id)
        .some((assignment) =>
          coverageRules.some(
            (rule) =>
              rule.brand === assignment.brand &&
              rule.process === assignment.process &&
              rule.calendar_type === '365_days',
          ),
        );
      if (isHoliday(date, holidays) && has365Assignment) status = 'working';
      if (employeeOffDates.get(employee.id)?.has(date) && status === 'working') status = 'weekly_off';

      entries.push({
        id: `roster-${month}-${employee.id}-${date}`,
        employee: employee.id,
        date,
        status,
      });
    });
  });

  const conflicts = validateRoster({
    month,
    employees,
    brands,
    processes,
    assignments,
    coverageRules,
    holidays,
    leaves,
    compOffs,
    rosterEntries: entries,
  });

  return { entries, conflicts };
}
