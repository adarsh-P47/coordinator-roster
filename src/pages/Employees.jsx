import { useMemo, useState } from 'react';
import { FileUp, Plus } from 'lucide-react';
import * as api from '../services/api';
import { useData } from '../hooks/useData';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Loading from '../components/ui/Loading';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import FormField from '../components/ui/FormField';
import DataTable from '../components/ui/DataTable';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../hooks/useToast';
import CsvImportModal from '../components/ui/CsvImportModal';
import { hasEarlierDuplicate } from '../utils/csvValidation';

const employeeCsvColumns = [
  { name: 'name', required: true, description: 'Employee full name', example: 'Aarav Sharma' },
  { name: 'pod', required: true, description: 'Must match an existing pod name', example: 'North Star' },
  { name: 'preferred_weekly_off', required: false, description: 'Optional; Monday through Sunday', example: 'Sunday' },
  { name: 'weekly_offs_per_week', required: false, description: 'Number from 0 to 7; defaults to 1', example: '1' },
];

const inputClass = 'h-10 w-full rounded-lg border border-border bg-card px-3 text-sm text-text outline-none focus:border-link-border';

export default function Employees() {
  const employees = useData(api.getEmployees);
  const pods = useData(api.getPods);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importSaving, setImportSaving] = useState(false);
  const { toast } = useToast();
  const podMap = useMemo(() => new Map((pods.data || []).map((pod) => [pod.id, pod.name])), [pods.data]);
  const validateEmployeeRow = (row, _index, previousRows = []) => {
    const name = String(row.name || '').trim();
    const pod = String(row.pod || '').trim();
    if (!name) return 'Name is required.';
    if (!(pods.data || []).some((item) => item.name.toLowerCase() === pod.toLowerCase())) return `Pod "${pod}" does not match an existing pod.`;
    if ((employees.data || []).some((item) => item.name.trim().toLowerCase() === name.toLowerCase())) return `Employee "${name}" already exists.`;
    const weeklyOff = String(row.preferred_weekly_off || '').trim();
    if (weeklyOff && !['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].some((day) => day.toLowerCase() === weeklyOff.toLowerCase())) {
      return 'Preferred weekly off must be Monday through Sunday.';
    }
    const count = String(row.weekly_offs_per_week || '').trim();
    if (count && (!/^\d+$/.test(count) || Number(count) > 7)) return 'Weekly offs per week must be a whole number from 0 to 7.';
    if (hasEarlierDuplicate(previousRows, row, (item) => String(item.name || '').trim().toLowerCase())) {
      return `Employee "${name}" appears more than once in this CSV.`;
    }
    return '';
  };

  async function importEmployees(rows) {
    setImportSaving(true);
    const existing = new Set((employees.data || []).map((item) => item.name.trim().toLowerCase()));
    let added = 0;
    try {
      for (const row of rows) {
        const name = String(row.name).trim();
        const normalized = name.toLowerCase();
        if (existing.has(normalized)) continue;
        const podName = String(row.pod).trim().toLowerCase();
        const pod = (pods.data || []).find((item) => item.name.toLowerCase() === podName);
        const weeklyOff = String(row.preferred_weekly_off || '').trim();
        await api.saveEmployee({
          id: `emp-${crypto.randomUUID()}`,
          name,
          pod: pod.id,
          preferred_weekly_off: weeklyOff
            ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].find((day) => day.toLowerCase() === weeklyOff.toLowerCase())
            : undefined,
          weekly_offs_per_week: String(row.weekly_offs_per_week || '').trim() ? Number(row.weekly_offs_per_week) : 1,
        });
        existing.add(normalized);
        added += 1;
      }
      await employees.reload();
      return added;
    } catch (saveError) {
      await employees.reload();
      throw saveError;
    } finally {
      setImportSaving(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const item = {
      id: editing?.id || `emp-${crypto.randomUUID()}`,
      name: form.get('name').trim(),
      pod: form.get('pod'),
      preferred_weekly_off: form.get('preferred_weekly_off') || undefined,
      weekly_offs_per_week: Number(form.get('weekly_offs_per_week')),
    };
    if (!item.name || !item.pod) return setError('Name and pod are required.');
    try {
      await api.saveEmployee(item);
      toast.success(editing.id ? 'Employee updated' : 'Employee added');
      setEditing(null);
      setError('');
      employees.reload();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Unable to save employee.';
      setError(message);
      toast.error(message);
    }
  }

  async function remove() {
    if (!deleting) return;
    try {
      await api.deleteEmployee(deleting.id);
      toast.success('Employee deleted');
      setDeleting(null);
      employees.reload();
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : 'Unable to delete employee.');
    }
  }

  if (employees.loading || pods.loading) return <Loading label="Loading employees..." />;
  return (
    <div className="space-y-5">
      <PageHeader title="Employees" description="Manage people, pods and weekly-off preferences.">
        {!importSaving && <Button variant="secondary" onClick={() => setImportOpen(true)}><FileUp size={16} /> Import CSV</Button>}
        <Button onClick={() => { setError(''); setEditing({}); }}><Plus size={16} /> Add employee</Button>
      </PageHeader>
      <Card>
        <DataTable
          columns={[
            { key: 'name', label: 'Name' },
            { key: 'pod', label: 'Pod', render: (row) => podMap.get(row.pod) || row.pod },
            { key: 'preferred_weekly_off', label: 'Preferred off', render: (row) => row.preferred_weekly_off || 'Not set' },
            { key: 'weekly_offs_per_week', label: 'Offs / week' },
          ]}
          rows={employees.data || []}
          onEdit={(row) => { setError(''); setEditing(row); }}
          onDelete={setDeleting}
          emptyTitle="No employees"
        />
      </Card>
      <Modal open={Boolean(editing)} title={editing?.id ? 'Edit employee' : 'Add employee'} onClose={() => setEditing(null)}
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" form="employee-form">{editing?.id ? 'Save' : 'Add'}</Button></>}
      >
        {editing && (
          <form id="employee-form" onSubmit={submit} className="space-y-4">
            <FormField label="Name" required><input name="name" defaultValue={editing.name || ''} className={inputClass} /></FormField>
            <FormField label="Pod" required>
              <select name="pod" defaultValue={editing.pod || ''} className={inputClass}><option value="">Select pod</option>{(pods.data || []).map((pod) => <option key={pod.id} value={pod.id}>{pod.name}</option>)}</select>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Preferred weekly off"><select name="preferred_weekly_off" defaultValue={editing.preferred_weekly_off || ''} className={inputClass}><option value="">No preference</option>{['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day) => <option key={day}>{day}</option>)}</select></FormField>
              <FormField label="Offs per week"><input name="weekly_offs_per_week" type="number" min="0" max="7" defaultValue={editing.weekly_offs_per_week ?? 1} className={inputClass} /></FormField>
            </div>
            {error && <p className="text-sm text-danger-text">{error}</p>}
          </form>
        )}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} title="Delete employee" description={`Delete ${deleting?.name}? This may affect assignments and roster entries.`} confirmLabel="Delete" danger onClose={() => setDeleting(null)} onConfirm={remove} />
      <CsvImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import employees"
        columns={employeeCsvColumns}
        templateFileName="employees-template.csv"
        validateRow={validateEmployeeRow}
        onImport={importEmployees}
        saving={importSaving}
      />
    </div>
  );
}
