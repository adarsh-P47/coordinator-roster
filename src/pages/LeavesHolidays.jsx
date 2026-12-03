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

const leaveCsvColumns = [
  { name: 'employee', required: true, description: 'Must match an existing employee name', example: 'Aarav Sharma' },
  { name: 'date', required: true, description: 'Date in YYYY-MM-DD format', example: '2026-12-15' },
  { name: 'status', required: true, description: 'approved or pending', example: 'approved' },
];

const holidayCsvColumns = [
  { name: 'date', required: true, description: 'Date in YYYY-MM-DD format', example: '2026-12-25' },
  { name: 'name', required: true, description: 'Holiday name', example: 'Christmas' },
];

function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export default function LeavesHolidays(){
  const leaves=useData(api.getLeaves);const comp=useData(api.getCompOffs);const holidays=useData(api.getHolidays);const employees=useData(api.getEmployees);
  const [tab,setTab]=useState('leaves');const [editing,setEditing]=useState(null);const [deleting,setDeleting]=useState(null);
  const [importOpen,setImportOpen]=useState(false);const [importSaving,setImportSaving]=useState(false);
  const { toast } = useToast();
  const names=useMemo(()=>new Map((employees.data||[]).map(e=>[e.id,e.name])),[employees.data]);
  const validateLeaveRow = (row, _index, previousRows=[]) => {
    const employeeName=String(row.employee||'').trim();
    const employee=(employees.data||[]).find(item=>item.name.trim().toLowerCase()===employeeName.toLowerCase());
    if(!employee)return `Employee "${employeeName}" does not match an existing employee.`;
    const date=String(row.date||'').trim();
    if(!isValidIsoDate(date))return 'Date must be a valid date in YYYY-MM-DD format.';
    const status=String(row.status||'').trim().toLowerCase();
    if(!['approved','pending'].includes(status))return 'Status must be approved or pending.';
    if((leaves.data||[]).some(item=>item.employee===employee.id&&item.date===date))return `${employeeName} already has a leave on ${date}.`;
    if(hasEarlierDuplicate(previousRows,row,item=>{
      const matchedEmployee=(employees.data||[]).find(candidate=>candidate.name.trim().toLowerCase()===String(item.employee||'').trim().toLowerCase());
      return `${matchedEmployee?.id||String(item.employee||'').trim().toLowerCase()}|${String(item.date||'').trim()}`;
    }))return `${employeeName} appears more than once with a leave on ${date} in this CSV.`;
    return '';
  };
  const validateHolidayRow = (row, _index, previousRows=[]) => {
    const date=String(row.date||'').trim();
    if(!isValidIsoDate(date))return 'Date must be a valid date in YYYY-MM-DD format.';
    const name=String(row.name||'').trim();
    if((holidays.data||[]).some(item=>item.date===date&&item.name.trim().toLowerCase()===name.toLowerCase()))return `A holiday named "${name}" already exists on ${date}.`;
    if(hasEarlierDuplicate(previousRows,row,item=>String(item.date||'').trim()))return `A holiday already appears on ${date} in this CSV.`;
    return '';
  };

  async function importRecords(rows) {
    setImportSaving(true);
    let added=0;
    try {
      if(tab==='leaves'){
        const existing=new Set((leaves.data||[]).map(item=>`${item.employee}|${item.date}`));
        const employeeByName=new Map((employees.data||[]).map(item=>[item.name.trim().toLowerCase(),item]));
        for(const row of rows){
          const employee=employeeByName.get(String(row.employee).trim().toLowerCase());
          const date=String(row.date).trim();
          const key=`${employee.id}|${date}`;
          if(existing.has(key))continue;
          await api.saveLeave({id:`leave-${crypto.randomUUID()}`,employee:employee.id,date,status:String(row.status).trim().toLowerCase()});
          existing.add(key);added+=1;
        }
        await leaves.reload();
      } else {
        const existing=new Set((holidays.data||[]).map(item=>`${item.date}|${item.name.trim().toLowerCase()}`));
        for(const row of rows){
          const date=String(row.date).trim();
          const name=String(row.name).trim();
          const key=`${date}|${name.toLowerCase()}`;
          if(existing.has(key))continue;
          await api.saveHoliday({id:`holiday-${crypto.randomUUID()}`,date,name});
          existing.add(key);added+=1;
        }
        await holidays.reload();
      }
      return added;
    } catch(error) {
      await Promise.all([leaves.reload(),holidays.reload()]);
      throw error;
    } finally {
      setImportSaving(false);
    }
  }
  function openForm(record={}){setEditing({employee:'',date:'',status:'approved',name:'',...record});}
  async function submit(event){
    event.preventDefault();if(!editing)return;const form=new FormData(event.currentTarget);
    try {
      if(tab==='leaves')await api.saveLeave({id:editing.id||`leave-${crypto.randomUUID()}`,employee:form.get('employee'),date:form.get('date'),status:form.get('status')});
      if(tab==='comp')await api.saveCompOff({id:editing.id||`compoff-${crypto.randomUUID()}`,employee:form.get('employee'),date:form.get('date')});
      if(tab==='holidays')await api.saveHoliday({id:editing.id||`holiday-${crypto.randomUUID()}`,date:form.get('date'),name:form.get('name')});
      const label=tab==='leaves'?'Leave':tab==='comp'?'Comp-off':'Holiday';
      toast.success(`${label} ${editing.id?'updated':'added'}`);
      setEditing(null);leaves.reload();comp.reload();holidays.reload();
    } catch(error) { toast.error(error instanceof Error?error.message:'Unable to save record.'); }
  }
  async function remove(){
    if(!deleting)return;
    try {
      if(tab==='leaves'){await api.deleteLeave(deleting.id);toast.success('Leave deleted');}
      if(tab==='comp'){await api.deleteCompOff(deleting.id);toast.success('Comp-off deleted');}
      if(tab==='holidays'){await api.deleteHoliday(deleting.id);toast.success('Holiday deleted');}
      setDeleting(null);leaves.reload();comp.reload();holidays.reload();
    } catch(error) { toast.error(error instanceof Error?error.message:'Unable to delete record.'); }
  }
  if([leaves,comp,holidays,employees].some(hook=>hook.loading&&!hook.data))return <Loading />;
  return <div className="space-y-5"><PageHeader title="Leaves, Comp-offs & Holidays" description="Maintain shared off days and employee availability.">{tab!=='comp'&&!importSaving&&<Button variant="secondary" onClick={()=>setImportOpen(true)}><FileUp size={16}/> Import CSV</Button>}<Button onClick={()=>openForm()}><Plus size={16}/> Add</Button></PageHeader><div className="flex gap-2">{[['leaves','Leaves'],['comp','Comp-offs'],['holidays','Holidays']].map(([key,label])=><button type="button" key={key} onClick={()=>setTab(key)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${tab===key?'bg-active text-link':'text-text-muted hover:bg-hover'}`}>{label}</button>)}</div>
    <Card>{tab==='leaves'&&<DataTable columns={[{key:'employee',label:'Employee',render:r=>names.get(r.employee)||r.employee},{key:'date',label:'Date'},{key:'status',label:'Status'}]} rows={leaves.data||[]} onEdit={record=>openForm(record)} onDelete={setDeleting} animateRows/>} {tab==='comp'&&<DataTable columns={[{key:'employee',label:'Employee',render:r=>names.get(r.employee)||r.employee},{key:'date',label:'Date'}]} rows={comp.data||[]} onEdit={record=>openForm(record)} onDelete={setDeleting} animateRows/>} {tab==='holidays'&&<DataTable columns={[{key:'date',label:'Date'},{key:'name',label:'Holiday'}]} rows={holidays.data||[]} onEdit={record=>openForm(record)} onDelete={setDeleting} animateRows/>}</Card>
    <Modal open={Boolean(editing)} title={`${editing?.id?'Edit':'Add'} ${tab==='leaves'?'leave':tab==='comp'?'comp-off':'holiday'}`} onClose={()=>setEditing(null)} footer={<><Button variant="secondary" onClick={()=>setEditing(null)}>Cancel</Button><Button type="submit" form="leave-form">Save</Button></>}>{editing&&<form id="leave-form" onSubmit={submit} className="space-y-4">{tab==='holidays'?<><FormField label="Holiday name"><input name="name" defaultValue={editing.name||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm"/></FormField><FormField label="Date"><input name="date" type="date" defaultValue={editing.date||'2026-12-25'} className="h-10 w-full rounded-lg border border-border px-3 text-sm"/></FormField></>:<><FormField label="Employee"><select name="employee" defaultValue={editing.employee||''} className="h-10 w-full rounded-lg border border-border px-3 text-sm">{(employees.data||[]).map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></FormField><FormField label="Date"><input name="date" type="date" defaultValue={editing.date||'2026-12-01'} className="h-10 w-full rounded-lg border border-border px-3 text-sm"/></FormField>{tab==='leaves'&&<FormField label="Status"><select name="status" defaultValue={editing.status||'approved'} className="h-10 w-full rounded-lg border border-border px-3 text-sm"><option value="approved">Approved</option><option value="pending">Pending</option></select></FormField>}</>}</form>}</Modal>
    <ConfirmDialog open={Boolean(deleting)} title="Delete record" description="Delete this record?" danger onClose={()=>setDeleting(null)} onConfirm={remove}/>
    <CsvImportModal
      open={importOpen}
      onClose={()=>setImportOpen(false)}
      title={`Import ${tab==='leaves'?'leaves':'holidays'}`}
      columns={tab==='leaves'?leaveCsvColumns:holidayCsvColumns}
      templateFileName={`${tab}-template.csv`}
      validateRow={tab==='leaves'?validateLeaveRow:validateHolidayRow}
      onImport={importRecords}
      saving={importSaving}
    />
  </div>;
}
