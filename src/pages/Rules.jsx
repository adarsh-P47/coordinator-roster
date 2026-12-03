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

export default function Rules() {
  const rules=useData(api.getCoverageRules); const brands=useData(api.getBrands); const processes=useData(api.getProcesses);
  const [editing,setEditing]=useState(null); const [deleting,setDeleting]=useState(null);
  const { toast } = useToast();
  const brandMap=useMemo(()=>new Map((brands.data||[]).map(b=>[b.id,b.name])),[brands.data]);
  const processMap=useMemo(()=>new Map((processes.data||[]).map(p=>[p.id,p.name])),[processes.data]);
  async function submit(event){
    event.preventDefault();if(!editing)return;const form=new FormData(event.currentTarget);
    try {
      await api.saveCoverageRule({id:editing.id||`rule-${crypto.randomUUID()}`,brand:form.get('brand'),process:form.get('process'),calendar_type:form.get('calendar_type'),min_staff:Number(form.get('min_staff')),weekday_overrides:{}});
      toast.success(editing.id?'Rule updated':'Rule saved');
      setEditing(null);rules.reload();
    } catch(error) { toast.error(error instanceof Error?error.message:'Unable to save rule.'); }
  }
  async function remove(){
    if(!deleting)return;
    try { await api.deleteCoverageRule(deleting.id);toast.success('Rule deleted');setDeleting(null);rules.reload(); }
    catch(error) { toast.error(error instanceof Error?error.message:'Unable to delete rule.'); }
  }
  if(rules.loading||brands.loading||processes.loading)return <Loading />;
  return <div className="space-y-5"><PageHeader title="Coverage Rules" description="Define operating calendars and minimum staffing."><Button onClick={()=>setEditing({})}><Plus size={16}/> Add rule</Button></PageHeader>
    <Card><DataTable columns={[{key:'brand',label:'Brand',render:r=>brandMap.get(r.brand)||r.brand},{key:'process',label:'Process',render:r=>processMap.get(r.process)||r.process},{key:'calendar_type',label:'Calendar'},{key:'min_staff',label:'Minimum'}]} rows={rules.data||[]} onEdit={setEditing} onDelete={setDeleting}/></Card>
    <Modal open={Boolean(editing)} title={editing?.id?'Edit coverage rule':'Add coverage rule'} onClose={()=>setEditing(null)} footer={<><Button variant="secondary" onClick={()=>setEditing(null)}>Cancel</Button><Button type="submit" form="rule-form">Save</Button></>}>{editing&&<form id="rule-form" onSubmit={submit} className="space-y-4"><FormField label="Brand"><select name="brand" defaultValue={editing.brand||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm">{(brands.data||[]).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></FormField><FormField label="Process"><select name="process" defaultValue={editing.process||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm">{(processes.data||[]).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></FormField><FormField label="Calendar type"><select name="calendar_type" defaultValue={editing.calendar_type||'365_days'} className="h-10 w-full rounded-lg border border-border px-3 text-sm"><option value="365_days">365 days</option><option value="daily_except_holidays">Daily except holidays</option><option value="sundays_and_holidays_off">Sundays and holidays off</option></select></FormField><FormField label="Minimum staff"><input type="number" min="0" name="min_staff" defaultValue={editing.min_staff??1} className="h-10 w-full rounded-lg border border-border px-3 text-sm"/></FormField></form>}</Modal>
    <ConfirmDialog open={Boolean(deleting)} title="Delete rule" description="Delete this coverage rule?" danger onClose={()=>setDeleting(null)} onConfirm={remove}/>
  </div>;
}
