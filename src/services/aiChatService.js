import * as api from './api';
import { supabase } from './supabaseClient';
import { generateRoster } from '../utils/generator';
import { getBackupSuggestions } from '../utils/suggestions';
import { validateRoster } from '../utils/validator';
import { getWeekday, isHoliday, isSunday } from '../utils/calendar';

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
    holidays,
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

function getLocalDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function normalizeText(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function findMentioned(items, query) {
  const normalizedQuery = ` ${normalizeText(query)} `;
  const exact = items.find((item) => {
    const name = normalizeText(item.name);
    return name && normalizedQuery.includes(` ${name} `);
  });
  if (exact) return exact;

  const partialMatches = items.filter((item) =>
    normalizeText(item.name)
      .split(' ')
      .some((token) => token.length > 3 && normalizedQuery.includes(` ${token} `)),
  );
  return partialMatches.length === 1 ? partialMatches[0] : null;
}

function getDateForQuery(message, today) {
  const explicitDate = message.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
  if (explicitDate) return explicitDate;
  const normalizedQuery = normalizeText(message);
  if (/\btoday\b/.test(normalizedQuery)) return today;

  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const requestedWeekday = weekdays.find((day) => new RegExp(`\\b${day.toLowerCase()}s?\\b`).test(normalizedQuery));
  if (!requestedWeekday) return null;

  const todayDate = new Date(`${today}T00:00:00`);
  const offset = (weekdays.indexOf(requestedWeekday) - todayDate.getDay() + 7) % 7;
  todayDate.setDate(todayDate.getDate() + offset);
  return `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;
}

function formatEmployee(employee, workspace, date) {
  const pod = workspace.pods.find((item) => item.id === employee.pod)?.name || 'Unassigned';
  const assignments = workspace.assignments
    .filter((assignment) => assignment.employee === employee.id)
    .map((assignment) => {
      const brand = workspace.brands.find((item) => item.id === assignment.brand)?.name || assignment.brand;
      const process = workspace.processes.find((item) => item.id === assignment.process)?.name || assignment.process;
      return `${brand} / ${process}`;
    });
  const entry = date && workspace.rosterEntries.find((item) => item.employee === employee.id && item.date === date);
  const status = entry ? entry.status.replaceAll('_', ' ') : 'no roster entry';
  const role = employee.role || employee.title || assignments.join(', ') || 'No brand/process assigned';
  return `- ${employee.name} · ${pod} · ${role}${date ? ` · ${status} on ${date}` : ''}${employee.preferred_weekly_off ? ` · preferred off: ${employee.preferred_weekly_off}` : ''}`;
}

function summarizeRoster(workspace) {
  const pods = workspace.pods.map((pod) => {
    const headcount = workspace.employees.filter((employee) => employee.pod === pod.id).length;
    return `${pod.name}: ${headcount}`;
  });
  const brands = new Set(workspace.brands.map((brand) => normalizeText(brand.name)));
  return `Live roster summary: ${workspace.employees.length} staff, ${workspace.pods.length} pods, and ${brands.size} unique brands.\nHeadcount by pod:\n${pods.map((line) => `- ${line}`).join('\n')}`;
}

function getAvailabilityReply(date, workspace) {
  if (!date.startsWith(`${workspace.month}-`)) {
    return `The live roster currently loaded is for ${workspace.month}; ${date} is outside that roster month.`;
  }
  const employees = new Map(workspace.employees.map((employee) => [employee.id, employee]));
  const entries = workspace.rosterEntries.filter((entry) => entry.date === date);
  if (!entries.length) return `No roster entries were found for ${date}.`;

  const labels = {
    weekly_off: 'Off',
    leave: 'On leave',
    comp_off: 'On comp-off',
    public_holiday: 'Public holiday',
  };
  const active = entries.filter((entry) => entry.status === 'working');
  const awayByStatus = new Map();
  entries.filter((entry) => entry.status !== 'working').forEach((entry) => {
    const status = labels[entry.status] || entry.status.replaceAll('_', ' ');
    if (!awayByStatus.has(status)) awayByStatus.set(status, []);
    awayByStatus.get(status).push(employees.get(entry.employee)?.name || entry.employee);
  });
  const lines = [
    `Roster availability for ${date} (${getWeekday(date)}):`,
    `Working (${active.length}): ${active.map((entry) => employees.get(entry.employee)?.name || entry.employee).join(', ') || 'none'}.`,
  ];
  awayByStatus.forEach((names, status) => lines.push(`${status} (${names.length}): ${names.join(', ')}.`));
  return lines.join('\n');
}

function getLeaveReply(workspace, employee) {
  const targetId = employee?.id;
  const leaves = workspace.leaves.filter((leave) => !targetId || leave.employee === targetId);
  const compOffs = workspace.compOffs.filter((item) => !targetId || item.employee === targetId);
  const employeeNames = new Map(workspace.employees.map((item) => [item.id, item.name]));
  const rows = [
    ...leaves.map((leave) => `- ${employeeNames.get(leave.employee) || leave.employee}: leave on ${leave.date} (${leave.status}).`),
    ...compOffs.map((item) => `- ${employeeNames.get(item.employee) || item.employee}: comp-off on ${item.date}.`),
  ].sort();
  return rows.length
    ? `Leave and comp-off records for ${workspace.month}:\n${rows.join('\n')}`
    : `No leave or comp-off records found${employee ? ` for ${employee.name}` : ` for ${workspace.month}`}.`;
}

function getPodReply(pod, workspace) {
  const members = workspace.employees.filter((employee) => employee.pod === pod.id);
  return `${pod.name} pod · ${members.length} staff:\n${members.map((employee) => formatEmployee(employee, workspace)).join('\n')}`;
}

function isCoverageOpen(rule, date, holidays) {
  if (!rule) return false;
  if (isHoliday(date, holidays) && rule.calendar_type !== '365_days') return false;
  if (rule.calendar_type === 'sundays_and_holidays_off' && isSunday(date)) return false;
  return ['365_days', 'daily_except_holidays', 'sundays_and_holidays_off'].includes(rule.calendar_type);
}

function getBrandCoverage(brand, date, workspace) {
  const assignments = workspace.assignments.filter((item) => item.brand === brand.id);
  const assignedIds = new Set(assignments.map((item) => item.employee));
  const workingIds = new Set(workspace.rosterEntries
    .filter((entry) => entry.date === date && entry.status === 'working')
    .map((entry) => entry.employee));
  const activeIds = new Set(assignments.filter((item) => workingIds.has(item.employee)).map((item) => item.employee));
  const brandRules = workspace.coverageRules.filter((rule) => rule.brand === brand.id);
  const undercovered = brandRules.some((rule) => {
    if (!isCoverageOpen(rule, date, workspace.holidays)) return false;
    const processAssignments = assignments.filter((item) => item.process === rule.process);
    const processActive = processAssignments.filter((item) => workingIds.has(item.employee));
    const required = Number(rule.weekday_overrides?.[getWeekday(date)] ?? rule.min_staff) || 0;
    return processActive.length < required;
  });
  const staff = [...assignedIds]
    .map((employeeId) => workspace.employees.find((employee) => employee.id === employeeId))
    .filter(Boolean);
  return { activeCount: activeIds.size, staff, undercovered };
}

function getBrandReply(brand, date, workspace) {
  const coverage = getBrandCoverage(brand, date, workspace);
  const assigned = coverage.staff.map((employee) => {
    const pod = workspace.pods.find((item) => item.id === employee.pod)?.name || 'Unassigned';
    const processes = workspace.assignments
      .filter((assignment) => assignment.employee === employee.id && assignment.brand === brand.id)
      .map((assignment) => workspace.processes.find((item) => item.id === assignment.process)?.name || assignment.process);
    return `- ${employee.name} · ${pod} · ${[...new Set(processes)].join(', ')}${employee.preferred_weekly_off ? ` · preferred off: ${employee.preferred_weekly_off}` : ''}`;
  }).join('\n');
  const status = coverage.undercovered ? 'LOW COVERAGE' : 'Coverage meets configured minimums';
  return `${brand.name} · ${coverage.activeCount} active of ${coverage.staff.length} assigned on ${date} · ${status}${assigned ? `\nAssigned staff:\n${assigned}` : '\nNo staff are assigned to this brand.'}`;
}

function getLowCoverageReply(date, workspace) {
  const rows = workspace.brands
    .map((brand) => {
      const coverage = getBrandCoverage(brand, date, workspace);
      return { brand, ...coverage };
    })
    .filter(({ undercovered }) => undercovered);
  if (!rows.length) return `No brands are below their configured active coverage minimums on ${date}.`;
  return `Brands below configured active coverage on ${date}:\n${rows.map(({ brand, activeCount, staff }) =>
    `- ${brand.name}: ${activeCount} active of ${staff.length} assigned.`,
  ).join('\n')}`;
}

function getConflictReply(workspace, employee, suggestFixes = false) {
  const employeeId = employee?.id;
  const conflicts = workspace.conflicts.filter((conflict) =>
    !employeeId || conflict.affectedEmployees?.includes(employeeId),
  );
  if (!conflicts.length) return 'No overlapping leave/shift assignments or roster conflicts were found in the current roster.';
  const employeeNames = new Map(workspace.employees.map((item) => [item.id, item.name]));
  const brandNames = new Map(workspace.brands.map((item) => [item.id, item.name]));
  const processNames = new Map(workspace.processes.map((item) => [item.id, item.name]));
  let reply = `Found ${conflicts.length} roster conflict(s):\n${conflicts.slice(0, 15).map((conflict) => {
    const affected = conflict.affectedEmployees?.map((id) => employeeNames.get(id) || id).join(', ');
    return `- ${conflict.severity.toUpperCase()} · ${conflict.date} · ${brandNames.get(conflict.brand) || conflict.brand || 'Roster'}${conflict.process ? ` / ${processNames.get(conflict.process) || conflict.process}` : ''}${affected ? ` · ${affected}` : ''}: ${conflict.reason}`;
  }).join('\n')}${conflicts.length > 15 ? `\n…and ${conflicts.length - 15} more.` : ''}`;
  if (suggestFixes) {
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

function getHolidayReply(date, workspace) {
  const holidays = workspace.holidays.filter((holiday) => holiday.date >= date).sort((a, b) => a.date.localeCompare(b.date));
  return holidays.length
    ? `Upcoming public holidays:\n${holidays.slice(0, 12).map((holiday) => `- ${holiday.date}: ${holiday.name}`).join('\n')}`
    : 'No upcoming public holidays are recorded in Supabase.';
}

export function parseRosterQuery(message, workspace) {
  const query = normalizeText(message);
  const today = getLocalDate();
  const date = getDateForQuery(message, today) || today;
  const employee = findMentioned(workspace.employees, message);
  const pod = findMentioned(workspace.pods, message);
  const brand = findMentioned(workspace.brands, message);
  const wantsSummary = /\b(summary|summarize|overview|headcount|total|how many|count|pod breakdown)\b/.test(query);
  const wantsLowCoverage = /\b(low coverage|fewer than|understaffed|understaff|coverage gaps?|coverage)\b/.test(query);
  const wantsLeave = /\b(leave|comp off|compoff|absent|away)\b/.test(query);
  const queryWithoutCompOff = query.replace(/\bcomp off\b/g, '');
  const hasDateIntent = /\b(today|working|available|availability|off|week off|weekly off|schedule|roster)\b/.test(queryWithoutCompOff) ||
    /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)s?\b/.test(query) ||
    /\b\d{4}-\d{2}-\d{2}\b/.test(message);

  if (wantsSummary && !pod && !brand) return summarizeRoster(workspace);
  if (pod) return getPodReply(pod, workspace);
  if (wantsLowCoverage && !brand) return getLowCoverageReply(date, workspace);
  if (brand) return getBrandReply(brand, date, workspace);
  if (/\bholiday|public holiday\b/.test(query)) return getHolidayReply(today, workspace);
  if (/\b(conflict|overlap|overlapping|double booking|double booked|warnings?|issue|suggest|fix)\b/.test(query)) {
    return getConflictReply(workspace, employee, /\b(suggest|fix)\b/.test(query));
  }
  if (wantsLeave && !hasDateIntent) return getLeaveReply(workspace, employee);
  if (employee && /\b(preferred|preference|weekly off)\b/.test(query)) {
    return `${employee.name}:\n${formatEmployee(employee, workspace)}`;
  }
  if (employee && hasDateIntent) {
    return `${employee.name}:\n${formatEmployee(employee, workspace, date)}`;
  }
  if (hasDateIntent) return getAvailabilityReply(date, workspace);

  if (employee) {
    return `${employee.name}:\n${formatEmployee(employee, workspace, date)}`;
  }
  if (/\b(employee|employees|staff member|staff|brand|pod|who is|tell me about|lookup|look up|availability for)\b/.test(query)) {
    return 'No matching employee, pod, or brand found in the live roster.';
  }
  if (wantsSummary) return summarizeRoster(workspace);
  return null;
}

function getUnparsedFallback(workspace) {
  return `I can answer questions about the live roster for ${workspace.month}, including staff and pod totals, daily availability, brand coverage, leave, holidays, and conflicts.`;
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
  const parsedReply = parseRosterQuery(prompt, workspace);
  if (parsedReply) return { reply: parsedReply, mode: 'local' };

  let data;
  try {
    let timeoutId;
    const result = await Promise.race([
      supabase.functions.invoke('roster-chat', {
        body: {
          message: prompt,
          history: normalizeHistory(history),
          context,
        },
      }),
      new Promise((resolve) => {
        timeoutId = setTimeout(() => resolve(null), 12000);
      }),
    ]).finally(() => clearTimeout(timeoutId));
    data = result?.data;
  } catch {
    data = null;
  }

  if (typeof data?.reply === 'string' && data.reply.trim()) {
    return { reply: data.reply.trim(), mode: 'ai' };
  }

  return {
    reply: getUnparsedFallback(workspace),
    mode: 'local',
  };
}
