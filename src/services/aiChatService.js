import * as api from './api';
import { supabase } from './supabaseClient';
import { generateRoster } from '../utils/generator';
import { validateRoster } from '../utils/validator';
import { getWeekday } from '../utils/calendar';

const HISTORY_LIMIT = 12;
const CONFLICT_CONTEXT_LIMIT = 80;

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getLocalDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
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
  const today = getLocalDate();
  const todayEntries = workspace.rosterEntries.filter((entry) => entry.date === today);
  const employeesByStatus = (status) => todayEntries
    .filter((entry) => entry.status === status)
    .map((entry) => employeeMap.get(entry.employee)?.name || entry.employee);
  const brandAssignments = workspace.brands.map((brand) => ({
    brand: brand.name,
    staff: workspace.assignments
      .filter((assignment) => assignment.brand === brand.id)
      .map((assignment) => {
        const employee = employeeMap.get(assignment.employee);
        if (!employee) return null;
        return {
          name: employee.name,
          pod: podMap.get(employee.pod)?.name || 'Unassigned',
          process: processMap.get(assignment.process) || assignment.process,
        };
      })
      .filter(Boolean),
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
    today,
    dayOfWeek: getWeekday(today),
    counts: {
      staff: workspace.employees.length,
      pods: workspace.pods.length,
      brands: workspace.brands.length,
    },
    pods: workspace.pods.map((pod) => ({
      name: pod.name,
      lead: employeeMap.get(pod.lead)?.name || null,
      staff: workspace.employees
        .filter((employee) => employee.pod === pod.id)
        .map((employee) => employee.name),
    })),
    brandAssignments,
    employees: workspace.employees.map((employee) => ({
      name: employee.name,
      pod: podMap.get(employee.pod)?.name || 'Unassigned',
      preferredWeeklyOff: employee.preferred_weekly_off || null,
      assignments: workspace.assignments
        .filter((assignment) => assignment.employee === employee.id)
        .map((assignment) => ({
          brand: brandMap.get(assignment.brand) || assignment.brand,
          process: processMap.get(assignment.process) || assignment.process,
        })),
    })),
    todayAvailability: {
      active: employeesByStatus('working'),
      off: employeesByStatus('weekly_off'),
      onLeave: employeesByStatus('leave'),
      compOff: employeesByStatus('comp_off'),
      publicHoliday: employeesByStatus('public_holiday'),
    },
    coverageRules: workspace.coverageRules.map((rule) => ({
      brand: brandMap.get(rule.brand) || rule.brand,
      process: processMap.get(rule.process) || rule.process,
      calendar: rule.calendar_type,
      minimumStaff: rule.min_staff,
      weekdayOverrides: rule.weekday_overrides,
    })),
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
    conflictSummary: {
      total: conflicts.length,
      errors: conflicts.filter((conflict) => conflict.severity === 'error').length,
      warnings: conflicts.filter((conflict) => conflict.severity === 'warning').length,
      items: conflicts.slice(0, CONFLICT_CONTEXT_LIMIT),
      omitted: Math.max(0, conflicts.length - CONFLICT_CONTEXT_LIMIT),
    },
  };
}

function normalizeHistory(history) {
  return history
    .filter((item) => ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
    .slice(-HISTORY_LIMIT)
    .map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
}

export async function sendRosterChatMessage({ message, history = [] }) {
  const question = message.trim();
  if (!question) throw new Error('Enter a question for the roster assistant.');
  if (question.length > 2000) throw new Error('Keep your message under 2,000 characters.');

  const workspace = await loadWorkspace(getCurrentMonth());
  const rosterContext = summarizeWorkspace(workspace);
  let timeoutId;

  try {
    const result = await Promise.race([
      supabase.functions.invoke('roster-assistant', {
        body: {
          question,
          rosterContext,
          history: normalizeHistory(history),
        },
      }),
      new Promise((resolve, reject) => {
        timeoutId = setTimeout(() => reject(new Error('The assistant request timed out.')), 12000);
      }),
    ]);

    if (result.error) {
      console.error('roster-assistant invocation returned an error:', result);
      throw new Error(result.error.message || 'The assistant function returned an error.');
    }

    const data = result.data;
    if (typeof data?.error === 'string' && data.error.trim()) {
      console.error('roster-assistant returned an error response:', result);
      return { error: data.error.trim() };
    }
    if (typeof data?.answer !== 'string' || !data.answer.trim()) {
      console.error('roster-assistant returned an invalid response:', result);
      throw new Error('The assistant returned an invalid response.');
    }

    return {
      answer: data.answer.trim(),
      highlights: Array.isArray(data.highlights)
        ? data.highlights.filter((item) =>
          typeof item?.label === 'string' && typeof item?.value === 'string'
        )
        : [],
      followUps: Array.isArray(data.followUps)
        ? data.followUps.filter((item) => typeof item === 'string' && item.trim())
        : [],
      mode: 'ai',
    };
  } catch (requestError) {
    console.error('roster-assistant request failed:', requestError);
    throw requestError;
  } finally {
    clearTimeout(timeoutId);
  }
}
