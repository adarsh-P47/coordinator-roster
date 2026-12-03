import { useMemo, useState } from 'react';
import { AlertTriangle, Building2, Users, UsersRound } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import * as api from '../services/api';
import { useData } from '../hooks/useData';
import { DEFAULT_MONTH } from '../data/constants';
import { generateRoster } from '../utils/generator';
import { validateRoster } from '../utils/validator';
import { getDaysInMonth, isCoverageRequired } from '../utils/calendar';
import { createId } from '../utils/helpers';
import Button from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import FormField from '../components/ui/FormField';
import Modal from '../components/ui/Modal';
import { useToast } from '../hooks/useToast';
import DashboardSkeleton from '../components/overview/DashboardSkeleton';
import DashboardSection from '../components/overview/DashboardSection';
import WelcomeBanner from '../components/overview/WelcomeBanner';
import StatCard from '../components/overview/StatCard';
import CoverageHealth from '../components/overview/CoverageHealth';
import NeedsAttention from '../components/overview/NeedsAttention';
import TodaySnapshot from '../components/overview/TodaySnapshot';
import PodSummary from '../components/overview/PodSummary';
import Upcoming from '../components/overview/Upcoming';
import QuickActions from '../components/overview/QuickActions';

const fieldClass = 'h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-text outline-none focus:border-link-border';

function getTodayDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getMonthStart(month) {
  return `${month}-01`;
}

export default function Overview() {
  const employees = useData(api.getEmployees);
  const brands = useData(api.getBrands);
  const processes = useData(api.getProcesses);
  const assignments = useData(api.getAssignments);
  const rules = useData(api.getCoverageRules);
  const holidays = useData(api.getHolidays);
  const leaves = useData(api.getLeaves);
  const compOffs = useData(api.getCompOffs);
  const pods = useData(api.getPods);
  const savedRoster = useData(api.getRosterEntries);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [month, setMonth] = useState(DEFAULT_MONTH);
  const [modal, setModal] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [generating, setGenerating] = useState(false);

  const hooks = [employees, brands, processes, assignments, rules, holidays, leaves, compOffs, pods, savedRoster];
  const loading = hooks.some((hook) => hook.loading);
  const dataError = hooks.find((hook) => hook.error)?.error;

  const dataset = useMemo(() => ({
    employees: employees.data || [],
    brands: brands.data || [],
    processes: processes.data || [],
    assignments: assignments.data || [],
    coverageRules: rules.data || [],
    holidays: holidays.data || [],
    leaves: leaves.data || [],
    compOffs: compOffs.data || [],
  }), [
    employees.data,
    brands.data,
    processes.data,
    assignments.data,
    rules.data,
    holidays.data,
    leaves.data,
    compOffs.data,
  ]);

  const generated = useMemo(() => {
    const savedForMonth = (savedRoster.data || []).filter((entry) => entry.date.startsWith(`${month}-`));
    if (savedForMonth.length) {
      return {
        entries: savedForMonth,
        conflicts: validateRoster({ month, ...dataset, rosterEntries: savedForMonth }),
      };
    }
    return generateRoster({ month, ...dataset });
  }, [month, dataset, savedRoster.data]);

  const errors = useMemo(
    () => generated.conflicts.filter((conflict) => conflict.severity === 'error').sort((a, b) => a.date.localeCompare(b.date)),
    [generated.conflicts],
  );
  const warningCount = generated.conflicts.filter((conflict) => conflict.severity === 'warning').length;
  const coverage = useMemo(() => {
    let total = 0;
    let covered = 0;
    const days = getDaysInMonth(month);
    dataset.coverageRules.forEach((rule) => {
      const processAssignments = dataset.assignments.filter(
        (assignment) => assignment.brand === rule.brand && assignment.process === rule.process,
      );
      days.forEach((date) => {
        if (!isCoverageRequired(rule, date, dataset.holidays)) return;
        total += 1;
        const available = processAssignments.filter((assignment) => {
          const entry = generated.entries.find((item) => item.employee === assignment.employee && item.date === date);
          return entry?.status === 'working' ||
            (rule.calendar_type === '365_days' && entry?.status === 'public_holiday');
        }).length;
        if (available >= Math.max(0, Number(rule.min_staff) || 0)) covered += 1;
      });
    });
    return { total, covered, gaps: total - covered };
  }, [month, dataset, generated.entries]);
  const processBreakdown = useMemo(() => {
    const days = getDaysInMonth(month);
    const summaries = new Map();
    dataset.coverageRules.forEach((rule) => {
      const process = dataset.processes.find((item) => item.id === rule.process);
      if (!process) return;
      const summary = summaries.get(process.name) || { name: process.name, covered: 0, total: 0 };
      const assigned = dataset.assignments.filter(
        (assignment) => assignment.brand === rule.brand && assignment.process === rule.process,
      );
      days.forEach((date) => {
        if (!isCoverageRequired(rule, date, dataset.holidays)) return;
        const available = assigned.filter((assignment) => {
          const entry = generated.entries.find((item) => item.employee === assignment.employee && item.date === date);
          return entry?.status === 'working' ||
            (rule.calendar_type === '365_days' && entry?.status === 'public_holiday');
        }).length;
        summary.total += 1;
        if (available >= Math.max(0, Number(rule.min_staff) || 0)) summary.covered += 1;
      });
      summaries.set(process.name, summary);
    });
    return [...summaries.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [month, dataset, generated.entries]);

  const today = getTodayDate();
  const selectedSnapshotDate = today.startsWith(`${month}-`) ? today : getMonthStart(month);
  const upcoming = useMemo(() => {
    const startDate = today.startsWith(`${month}-`) ? today : getMonthStart(month);
    const people = new Map(dataset.employees.map((employee) => [employee.id, employee.name]));
    return [
      ...dataset.leaves.map((leave) => ({
        id: leave.id,
        date: leave.date,
        type: 'Leave',
        label: leave.status === 'pending' ? 'Leave request pending' : 'Employee leave',
        person: people.get(leave.employee) || 'Unknown employee',
      })),
      ...dataset.compOffs.map((compOff) => ({
        id: compOff.id,
        date: compOff.date,
        type: 'Comp-off',
        label: 'Comp-off',
        person: people.get(compOff.employee) || 'Unknown employee',
      })),
      ...dataset.holidays.map((holiday) => ({
        id: holiday.id,
        date: holiday.date,
        type: 'Holiday',
        label: holiday.name,
        person: '',
      })),
    ]
      .filter((event) => event.date >= startDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [dataset, month, today]);

  const refresh = async (...selectedHooks) => {
    await Promise.all(selectedHooks.map((hook) => hook.reload()));
  };

  async function handleGenerate() {
    setGenerating(true);
    try {
      const result = generateRoster({ month, ...dataset });
      await api.saveRosterEntries([
        ...(savedRoster.data || []).filter((entry) => !entry.date.startsWith(`${month}-`)),
        ...result.entries,
      ]);
      await savedRoster.reload();
      toast.success(`Roster generated with ${result.conflicts.filter((item) => item.severity === 'error').length} open errors`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to generate roster.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleQuickAction(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      if (modal === 'leave') {
        await api.saveLeave({
          id: createId('leave'),
          employee: form.get('employee'),
          date: form.get('date'),
          status: 'approved',
        });
        await refresh(leaves);
      } else if (modal === 'employee') {
        await api.saveEmployee({
          id: createId('emp'),
          name: String(form.get('name') || '').trim(),
          pod: form.get('pod'),
          preferred_weekly_off: form.get('preferred_weekly_off') || undefined,
          weekly_offs_per_week: 1,
        });
        await refresh(employees);
      }
      setModal('');
      toast.success(modal === 'leave' ? 'Leave added' : 'Employee added');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save this record.');
    }
  }

  async function handleReset() {
    try {
      await api.resetSampleData();
      setShowResetConfirm(false);
      await refresh(employees, brands, processes, assignments, rules, holidays, leaves, compOffs, pods, savedRoster);
      toast.success('Sample data reset');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to reset sample data.');
    }
  }

  if (loading) return <DashboardSkeleton />;
  if (dataError) return <div role="alert" className="rounded-xl border border-danger-border bg-danger-bg p-5 text-sm text-danger-text">Unable to load the operations dashboard: {dataError}</div>;

  const podCount = pods.data?.length || 0;
  const activeOnSnapshot = generated.entries.filter(
    (entry) => entry.date === selectedSnapshotDate && entry.status === 'working',
  ).length;
  const multiStaffBrandCount = dataset.brands.filter((brand) => (
    new Set(dataset.assignments.filter((assignment) => assignment.brand === brand.id).map((assignment) => assignment.employee)).size > 1
  )).length;
  const singleStaffBrandCount = dataset.brands.filter((brand) => (
    new Set(dataset.assignments.filter((assignment) => assignment.brand === brand.id).map((assignment) => assignment.employee)).size === 1
  )).length;
  const stats = [
    {
      label: 'Employees',
      value: dataset.employees.length,
      hint: `${podCount} active pods`,
      detail: `${activeOnSnapshot} working · Avg ${podCount ? (dataset.employees.length / podCount).toFixed(0) : 0} / pod`,
      icon: Users,
      tone: 'indigo',
    },
    {
      label: 'Brands',
      value: dataset.brands.length,
      hint: `${dataset.processes.length} processes`,
      detail: `${singleStaffBrandCount} single · ${multiStaffBrandCount} multi-staff`,
      icon: Building2,
      tone: 'teal',
    },
    {
      label: 'Open errors',
      value: errors.length,
      hint: `${coverage.gaps} coverage gaps`,
      action: { label: 'Review', to: '/conflicts' },
      icon: AlertTriangle,
      tone: 'rose',
    },
    {
      label: 'Warnings',
      value: warningCount,
      hint: 'Preferences and schedule checks',
      action: { label: 'View checks', to: '/conflicts' },
      icon: UsersRound,
      tone: 'amber',
    },
  ];

  return (
    <div className="space-y-5">
      <WelcomeBanner month={month} onMonthChange={setMonth} onGenerate={handleGenerate} generating={generating} />
      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.05 } } }}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((stat) => (
          <DashboardSection key={stat.label}><StatCard {...stat} /></DashboardSection>
        ))}
      </motion.div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.05 } } }}
        className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3"
      >
        <DashboardSection className="h-full"><CoverageHealth {...coverage} processBreakdown={processBreakdown} /></DashboardSection>
        <DashboardSection className="h-full lg:col-span-2"><NeedsAttention errors={errors} brands={dataset.brands} processes={dataset.processes} onView={(date) => navigate(`/roster?date=${date}`)} /></DashboardSection>
      </motion.div>

      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.05 } } }}
        className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3"
      >
        <DashboardSection className="h-full"><TodaySnapshot date={selectedSnapshotDate} entries={generated.entries} totalStaff={dataset.employees.length} /></DashboardSection>
        <DashboardSection className="h-full"><PodSummary pods={pods.data || []} employees={dataset.employees} conflicts={generated.conflicts} /></DashboardSection>
        <DashboardSection className="h-full"><Upcoming events={upcoming} /></DashboardSection>
      </motion.div>

      <DashboardSection>
          <QuickActions
            onAddLeave={() => setModal('leave')}
            onAddEmployee={() => setModal('employee')}
            onViewConflicts={() => navigate('/conflicts')}
            onReset={() => setShowResetConfirm(true)}
          />
      </DashboardSection>

      <Modal
        open={Boolean(modal)}
        title={modal === 'leave' ? 'Add leave' : 'Add employee'}
        onClose={() => setModal('')}
        footer={<><Button variant="secondary" onClick={() => setModal('')}>Cancel</Button><Button type="submit" form="overview-quick-form">Save</Button></>}
      >
        {modal && (
          <form id="overview-quick-form" onSubmit={handleQuickAction} className="space-y-4">
            {modal === 'leave' ? (
              <>
                <FormField label="Employee" required>
                  <select name="employee" required className={fieldClass} defaultValue="">
                    <option value="" disabled>Select employee</option>
                    {dataset.employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
                  </select>
                </FormField>
                <FormField label="Leave date" required>
                  <input name="date" type="date" required defaultValue={selectedSnapshotDate} className={fieldClass} />
                </FormField>
              </>
            ) : (
              <>
                <FormField label="Employee name" required><input name="name" required className={fieldClass} /></FormField>
                <FormField label="Pod" required>
                  <select name="pod" required className={fieldClass} defaultValue="">
                    <option value="" disabled>Select pod</option>
                    {(pods.data || []).map((pod) => <option key={pod.id} value={pod.id}>{pod.name}</option>)}
                  </select>
                </FormField>
                <FormField label="Preferred weekly off">
                  <select name="preferred_weekly_off" className={fieldClass} defaultValue="">
                    <option value="">No preference</option>
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => <option key={day} value={day}>{day}</option>)}
                  </select>
                </FormField>
              </>
            )}
          </form>
        )}
      </Modal>
      <ConfirmDialog
        open={showResetConfirm}
        title="Reset sample data"
        description="This restores the original sample data and removes your local demo changes."
        confirmLabel="Reset data"
        danger
        onClose={() => setShowResetConfirm(false)}
        onConfirm={handleReset}
      />
    </div>
  );
}
