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

export default function BrandsProcesses() {
  const brands = useData(api.getBrands);
  const processes = useData(api.getProcesses);
  const assignments = useData(api.getAssignments);
  const employees = useData(api.getEmployees);
  const [tab,setTab]=useState('brands');
  const [editing,setEditing]=useState(null);
  const [deleting,setDeleting]=useState(null);
  const { toast } = useToast();
  const brandMap=useMemo(()=>new Map((brands.data||[]).map(b=>[b.id,b.name])),[brands.data]);
  const processMap=useMemo(()=>new Map((processes.data||[]).map(p=>[p.id,p.name])),[processes.data]);
  const employeeMap=useMemo(()=>new Map((employees.data||[]).map(e=>[e.id,e.name])),[employees.data]);
  async function submitBrand(event){
    event.preventDefault();if(!editing)return;const form=new FormData(event.currentTarget);
    try { await api.saveBrand({id:editing.id||`brand-${crypto.randomUUID()}`,name:form.get('name').trim()});toast.success(editing.id?'Brand updated':'Brand added');setEditing(null);brands.reload(); }
    catch(error){toast.error(error instanceof Error?error.message:'Unable to save brand.');}
  }
  async function submitProcess(event){
    event.preventDefault();if(!editing)return;const form=new FormData(event.currentTarget);
    try { await api.saveProcess({id:editing.id||`proc-${crypto.randomUUID()}`,name:form.get('name').trim(),brand:form.get('brand')});toast.success(editing.id?'Process updated':'Process added');setEditing(null);processes.reload(); }
    catch(error){toast.error(error instanceof Error?error.message:'Unable to save process.');}
  }
  async function submitAssignment(event){
    event.preventDefault();if(!editing)return;const form=new FormData(event.currentTarget);
    try { await api.saveAssignment({id:editing.id||`asg-${crypto.randomUUID()}`,employee:form.get('employee'),brand:form.get('brand'),process:form.get('process')});toast.success(editing.id?'Assignment updated':'Assignment added');setEditing(null);assignments.reload(); }
    catch(error){toast.error(error instanceof Error?error.message:'Unable to save assignment.');}
  }
  async function remove(){
    if(!deleting)return;
    try {
      if(tab==='brands'){await api.deleteBrand(deleting.id);toast.success('Brand deleted');}
      if(tab==='processes'){await api.deleteProcess(deleting.id);toast.success('Process deleted');}
      if(tab==='assignments'){await api.deleteAssignment(deleting.id);toast.success('Assignment deleted');}
      setDeleting(null);brands.reload();processes.reload();assignments.reload();
    } catch(error) { toast.error(error instanceof Error?error.message:'Unable to delete record.'); }
  }
  if(brands.loading||processes.loading||assignments.loading||employees.loading)return <Loading />;
  return <div className="space-y-5"><PageHeader title="Brands & Processes" description="Configure brands, processes and employee assignments."><Button onClick={()=>setEditing({})}><Plus size={16}/> Add {tab==='brands'?'brand':tab==='processes'?'process':'assignment'}</Button></PageHeader>
    <div className="flex gap-2">{[['brands','Brands'],['processes','Processes'],['assignments','Assignments']].map(([key,label])=><button type="button" key={key} onClick={()=>setTab(key)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab===key?'bg-active text-link':'text-text-muted hover:bg-hover'}`}>{label}</button>)}</div>
    <Card>{tab==='brands'&&<DataTable columns={[{key:'name',label:'Brand'}]} rows={brands.data||[]} onEdit={setEditing} onDelete={setDeleting}/>} {tab==='processes'&&<DataTable columns={[{key:'name',label:'Process'},{key:'brand',label:'Brand',render:(row)=>brandMap.get(row.brand)||row.brand}]} rows={processes.data||[]} onEdit={setEditing} onDelete={setDeleting}/>} {tab==='assignments'&&<DataTable columns={[{key:'employee',label:'Employee',render:(row)=>employeeMap.get(row.employee)||row.employee},{key:'brand',label:'Brand',render:(row)=>brandMap.get(row.brand)||row.brand},{key:'process',label:'Process',render:(row)=>processMap.get(row.process)||row.process}]} rows={assignments.data||[]} onEdit={setEditing} onDelete={setDeleting}/>}</Card>
    <Modal open={Boolean(editing)} title={`${editing?.id?'Edit':'Add'} ${tab==='brands'?'brand':tab==='processes'?'process':'assignment'}`} onClose={()=>setEditing(null)} footer={<><Button variant="secondary" onClick={()=>setEditing(null)}>Cancel</Button><Button type="submit" form={`brand-process-form`}>Save</Button></>}>
      {editing&&tab==='brands'&&<form id="brand-process-form" onSubmit={submitBrand} className="space-y-4"><FormField label="Brand name" required><input name="name" defaultValue={editing.name||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm"/></FormField></form>}
      {editing&&tab==='processes'&&<form id="brand-process-form" onSubmit={submitProcess} className="space-y-4"><FormField label="Process name" required><input name="name" defaultValue={editing.name||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm"/></FormField><FormField label="Brand"><select name="brand" defaultValue={editing.brand||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm">{(brands.data||[]).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></FormField></form>}
      {editing&&tab==='assignments'&&<form id="brand-process-form" onSubmit={submitAssignment} className="space-y-4"><FormField label="Employee"><select name="employee" defaultValue={editing.employee||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm">{(employees.data||[]).map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></FormField><FormField label="Brand"><select name="brand" defaultValue={editing.brand||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm">{(brands.data||[]).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></FormField><FormField label="Process"><select name="process" defaultValue={editing.process||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm">{(processes.data||[]).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></FormField></form>}
    </Modal>
    <ConfirmDialog open={Boolean(deleting)} title="Delete record" description="Delete this record?" danger onClose={()=>setDeleting(null)} onConfirm={remove}/>
  </div>;
}
