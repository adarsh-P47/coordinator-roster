import * as api from './api';
import { supabase } from './supabaseClient';
import { generateRoster } from '../utils/generator';
import { getBackupSuggestions } from '../utils/suggestions';
import { validateRoster } from '../utils/validator';

const HISTORY_LIMIT = 12;
const CONFLICT_CONTEXT_LIMIT = 80;

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

async function loadWorkspace(month) {
  const [
    employees,
    pods,
    brands,
    processes,
    assignments,
    coverageRules,
    holidays,
    leaves,
    compOffs,
    allRosterEntries,
  ] = await Promise.all([
    api.getEmployees(),
    api.getPods(),
    api.getBrands(),
    api.getProcesses(),
    api.getAssignments(),
    api.getCoverageRules(),
    api.getHolidays(),
    api.getLeaves(),
    api.getCompOffs(),
    api.getRosterEntries(),
  ]);
  const monthPrefix = `${month}-`;
  const savedEntries = allRosterEntries.filter((entry) => entry.date.startsWith(monthPrefix));
  const rosterSource = savedEntries.length ? 'saved roster' : 'generated preview (not saved)';
  const generated = savedEntries.length
    ? null
    : generateRoster({
      month,
      employees,
      pods,
      brands,
      processes,
      assignments,
      coverageRules,
      holidays,
      leaves,
      compOffs,
    });
  const rosterEntries = generated?.entries || savedEntries;
  const conflicts = generated?.conflicts || validateRoster({
    month,
    employees,
    brands,
    processes,
    assignments,
    coverageRules,
    holidays,
    leaves,
    compOffs,
    rosterEntries,
  });

  return {
    month,
    rosterSource,
    employees,
    pods,
    brands,
    processes,
    assignments,
    coverageRules,
    holidays: holidays.filter((holiday) => holiday.date.startsWith(monthPrefix)),
    leaves: leaves.filter((leave) => leave.date.startsWith(monthPrefix)),
    compOffs: compOffs.filter((compOff) => compOff.date.startsWith(monthPrefix)),
    rosterEntries,
    conflicts,
  };
}

function summarizeWorkspace(workspace) {
  const employeeMap = new Map(workspace.employees.map((employee) => [employee.id, employee]));
  const podMap = new Map(workspace.pods.map((pod) => [pod.id, pod]));
  const brandMap = new Map(workspace.brands.map((brand) => [brand.id, brand.name]));
  const processMap = new Map(workspace.processes.map((process) => [process.id, process.name]));
  const employees = workspace.employees.map((employee) => ({
    name: employee.name,
    pod: podMap.get(employee.pod)?.name || 'Unassigned',
    preferredWeeklyOff: employee.preferred_weekly_off || null,
    weeklyOffsPerWeek: employee.weekly_offs_per_week,
    assignments: workspace.assignments
      .filter((assignment) => assignment.employee === employee.id)
      .map((assignment) => ({
        brand: brandMap.get(assignment.brand) || assignment.brand,
        process: processMap.get(assignment.process) || assignment.process,
      })),
  }));
  const rosterByEmployee = workspace.employees.map((employee) => ({
    employee: employee.name,
    days: workspace.rosterEntries
      .filter((entry) => entry.employee === employee.id)
      .map((entry) => [entry.date.slice(-2), entry.status]),
  }));
  const conflicts = workspace.conflicts.map((conflict) => ({
    date: conflict.date,
    severity: conflict.severity,
    type: conflict.type,
    brand: brandMap.get(conflict.brand) || conflict.brand,
    process: processMap.get(conflict.process) || conflict.process,
    affectedEmployees: conflict.affectedEmployees
      .map((id) => employeeMap.get(id)?.name || id),
    reason: conflict.reason,
  }));

  return {
    month: workspace.month,
    rosterSource: workspace.rosterSource,
    pods: workspace.pods.map((pod) => ({
      name: pod.name,
      lead: employeeMap.get(pod.lead)?.name || null,
    })),
    brands: workspace.brands.map((brand) => brand.name),
    coverageRules: workspace.coverageRules.map((rule) => ({
      brand: brandMap.get(rule.brand) || rule.brand,
      process: processMap.get(rule.process) || rule.process,
      calendar: rule.calendar_type,
      minimumStaff: rule.min_staff,
      weekdayOverrides: rule.weekday_overrides,
    })),
    employees,
    leaves: workspace.leaves.map((leave) => ({
      employee: employeeMap.get(leave.employee)?.name || leave.employee,
      date: leave.date,
      status: leave.status,
    })),
    compOffs: workspace.compOffs.map((compOff) => ({
      employee: employeeMap.get(compOff.employee)?.name || compOff.employee,
      date: compOff.date,
    })),
    publicHolidays: workspace.holidays.map(({ date, name }) => ({ date, name })),
    rosterByEmployee,
    conflictSummary: {
      total: conflicts.length,
      errors: conflicts.filter((conflict) => conflict.severity === 'error').length,
      warnings: conflicts.filter((conflict) => conflict.severity === 'warning').length,
      items: conflicts.slice(0, CONFLICT_CONTEXT_LIMIT),
      omitted: Math.max(0, conflicts.length - CONFLICT_CONTEXT_LIMIT),
    },
  };
}

function createLocalReply(message, workspace) {
  const query = message.toLowerCase();
  const employeeMap = new Map(workspace.employees.map((employee) => [employee.id, employee]));
  const podMap = new Map(workspace.pods.map((pod) => [pod.id, pod.name]));
  const brandMap = new Map(workspace.brands.map((brand) => [brand.id, brand.name]));
  const processMap = new Map(workspace.processes.map((process) => [process.id, process.name]));
  const matchingEmployees = workspace.employees.filter((employee) =>
    query.includes(employee.name.toLowerCase()),
  );
  const monthNote = `For ${workspace.month}${workspace.rosterSource === 'generated preview (not saved)' ? ' (generated preview; not saved)' : ''}:`;

  if (/\b(leave|comp.?off|absent|away)\b/.test(query)) {
    const targetIds = new Set(matchingEmployees.map((employee) => employee.id));
    const leaves = workspace.leaves.filter((leave) => !targetIds.size || targetIds.has(leave.employee));
    const compOffs = workspace.compOffs.filter((compOff) => !targetIds.size || targetIds.has(compOff.employee));
    const lines = [
      ...leaves.map((leave) =>
        `- ${employeeMap.get(leave.employee)?.name || leave.employee}: leave on ${leave.date} (${leave.status}).`,
      ),
      ...compOffs.map((compOff) =>
        `- ${employeeMap.get(compOff.employee)?.name || compOff.employee}: comp-off on ${compOff.date}.`,
      ),
    ];
    return `${monthNote}\n${lines.length ? lines.join('\n') : 'No leave or comp-off records found.'}`;
  }

  if (/\b(weekly.?off|off day|days off|preference)\b/.test(query)) {
    const employees = matchingEmployees.length ? matchingEmployees : workspace.employees;
    const lines = employees.map((employee) => {
      const daysOff = workspace.rosterEntries
        .filter((entry) => entry.employee === employee.id && entry.status === 'weekly_off')
        .map((entry) => entry.date);
      return `- ${employee.name}: ${daysOff.length ? daysOff.join(', ') : 'no weekly-offs in this roster'}${employee.preferred_weekly_off ? `; preferred day: ${employee.preferred_weekly_off}` : ''}.`;
    });
    const warnings = workspace.conflicts.filter((conflict) =>
      ['preference', 'missing-weekly-off', 'fairness'].includes(conflict.type) &&
      (!matchingEmployees.length || conflict.affectedEmployees.some((id) =>
        matchingEmployees.some((employee) => employee.id === id),
      )),
    );
    const warningLines = warnings.slice(0, 10).map((conflict) =>
      `- ${conflict.date}: ${conflict.reason}`,
    );
    return `${monthNote}\n${lines.join('\n')}${warningLines.length ? `\nWeekly-off warnings:\n${warningLines.join('\n')}` : '\nNo weekly-off warnings for the selected employee(s).'}`;
  }

  const dateMatch = message.match(/\b\d{4}-\d{2}-\d{2}\b/);
  if (dateMatch && /\b(work|working|schedule|roster|staff|who)\b/.test(query)) {
    const dateEntries = workspace.rosterEntries.filter((entry) => entry.date === dateMatch[0]);
    const working = dateEntries
      .filter((entry) => entry.status === 'working')
      .map((entry) => employeeMap.get(entry.employee)?.name || entry.employee);
    const otherStatuses = dateEntries
      .filter((entry) => entry.status !== 'working')
      .map((entry) => `${employeeMap.get(entry.employee)?.name || entry.employee}: ${entry.status.replaceAll('_', ' ')}`);
    return `${monthNote}\n${working.length ? `Working on ${dateMatch[0]}: ${working.join(', ')}.` : `No working roster entries found for ${dateMatch[0]}.`}${otherStatuses.length ? `\nOther statuses: ${otherStatuses.join('; ')}.` : ''}`;
  }

  if (/\b(conflict|coverage|understaff|warning|issue|error|suggest|fix)\b/.test(query)) {
    const conflicts = matchingEmployees.length
      ? workspace.conflicts.filter((conflict) =>
        conflict.affectedEmployees.some((id) => matchingEmployees.some((employee) => employee.id === id)),
      )
      : workspace.conflicts;
    if (!conflicts.length) return `${monthNote}\nNo matching schedule conflicts or coverage warnings were found.`;

    const lines = conflicts.slice(0, 12).map((conflict) => {
      const brand = brandMap.get(conflict.brand) || conflict.brand;
      const process = processMap.get(conflict.process) || conflict.process;
      return `- ${conflict.severity.toUpperCase()} · ${conflict.date} · ${brand} / ${process}: ${conflict.reason}`;
    });
    let reply = `${monthNote}\nFound ${conflicts.length} matching conflict(s):\n${lines.join('\n')}`;

    if (/\b(suggest|fix)\b/.test(query)) {
      const coverageConflict = conflicts.find((conflict) => conflict.severity === 'error');
      const suggestions = getBackupSuggestions({
        conflict: coverageConflict,
        employees: workspace.employees,
        assignments: workspace.assignments,
        pods: workspace.pods,
        rosterEntries: workspace.rosterEntries,
      }).slice(0, 4);
      reply += suggestions.length
        ? `\nPossible coverage fixes to review (not applied):\n${suggestions.map((suggestion) => `- ${suggestion.action}: ${suggestion.employeeName} on ${suggestion.date}. ${suggestion.reason}`).join('\n')}\nRevalidate coverage before saving any change.`
        : '\nReview the roster for the affected date and consider an eligible backup; revalidate minimum staffing before saving changes.';
    }
    return reply;
  }

  if (matchingEmployees.length || /\b(employee|employees|team|staff|who works)\b/.test(query)) {
    const employees = matchingEmployees.length ? matchingEmployees : workspace.employees;
    return `${monthNote}\n${employees.slice(0, 30).map((employee) => {
      const assignmentNames = workspace.assignments
        .filter((assignment) => assignment.employee === employee.id)
        .map((assignment) => `${brandMap.get(assignment.brand) || assignment.brand} / ${processMap.get(assignment.process) || assignment.process}`);
      return `- ${employee.name} · ${podMap.get(employee.pod) || 'Unassigned'}${assignmentNames.length ? ` · ${assignmentNames.join(', ')}` : ''}${employee.preferred_weekly_off ? ` · prefers ${employee.preferred_weekly_off} off` : ''}`;
    }).join('\n')}${employees.length > 30 ? `\n…and ${employees.length - 30} more.` : ''}`;
  }

  return `I can look up employees, leave and comp-off records, weekly-offs, roster entries, and schedule conflicts for ${workspace.month}. Try asking “Who is on leave or comp-off?” or “Summarize current roster conflicts.”`;
}

function normalizeHistory(history) {
  return history
    .filter((item) => ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
    .slice(-HISTORY_LIMIT)
    .map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
}

export async function sendRosterChatMessage({ message, history = [] }) {
  const prompt = message.trim();
  if (!prompt) throw new Error('Enter a question for the roster assistant.');
  if (prompt.length > 2000) throw new Error('Keep your message under 2,000 characters.');

  const workspace = await loadWorkspace(getCurrentMonth());
  const context = summarizeWorkspace(workspace);
  let data;
  try {
    const result = await supabase.functions.invoke('roster-chat', {
      body: {
        message: prompt,
        history: normalizeHistory(history),
        context,
      },
    });
    data = result.data;
  } catch {
    data = null;
  }

  if (typeof data?.reply === 'string' && data.reply.trim()) {
    return { reply: data.reply.trim(), mode: 'ai' };
  }

  return {
    reply: `AI service is unavailable; answering locally from live roster data.\n\n${createLocalReply(prompt, workspace)}`,
    mode: 'local',
  };
}
