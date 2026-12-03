import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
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

export default function Pods() {
  const pods = useData(api.getPods);
  const employees = useData(api.getEmployees);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { toast } = useToast();
  const leadMap = useMemo(() => new Map((employees.data || []).map((employee) => [employee.id, employee.name])), [employees.data]);

  async function submit(event) {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    try {
      await api.savePod({ id: editing.id || `pod-${crypto.randomUUID()}`, name: form.get('name').trim(), lead: form.get('lead') });
      toast.success(editing.id ? 'Pod updated' : 'Pod added');
      setEditing(null);
      pods.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save pod.');
    }
  }
  async function remove() {
    if (!deleting) return;
    try {
      await api.deletePod(deleting.id);
      toast.success('Pod deleted');
      setDeleting(null);
      pods.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to delete pod.');
    }
  }
  if (pods.loading || employees.loading) return <Loading />;
  return (
    <div className="space-y-5">
      <PageHeader title="Pods" description="Organize employees into operations groups."><Button onClick={() => setEditing({})}><Plus size={16}/> Add pod</Button></PageHeader>
      <Card><DataTable columns={[{key:'name',label:'Pod'},{key:'lead',label:'Pod lead',render:(row)=>leadMap.get(row.lead)||'Unassigned'}]} rows={pods.data||[]} onEdit={setEditing} onDelete={setDeleting}/></Card>
      <Modal open={Boolean(editing)} title={editing?.id?'Edit pod':'Add pod'} onClose={()=>setEditing(null)} footer={<><Button variant="secondary" onClick={()=>setEditing(null)}>Cancel</Button><Button type="submit" form="pod-form">Save</Button></>}>
        {editing && <form id="pod-form" onSubmit={submit} className="space-y-4"><FormField label="Pod name" required><input name="name" defaultValue={editing.name||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm"/></FormField><FormField label="Pod lead"><select name="lead" defaultValue={editing.lead||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm"><option value="">Select lead</option>{(employees.data||[]).map(employee=><option key={employee.id} value={employee.id}>{employee.name}</option>)}</select></FormField></form>}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} title="Delete pod" description={`Delete ${deleting?.name}?`} danger onClose={()=>setDeleting(null)} onConfirm={remove}/>
    </div>
  );
}
