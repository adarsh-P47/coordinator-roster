import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, Download, Search, WandSparkles } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import * as api from '../services/api';
import { useData } from '../hooks/useData';
import { useRoster } from '../hooks/useRoster';
import { getDaysInMonth, isCoverageRequired } from '../utils/calendar';
import { getBackupSuggestions, applyBackupSuggestion } from '../utils/suggestions';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Loading from '../components/ui/Loading';
import Modal from '../components/ui/Modal';
import RosterGrid from '../components/roster/RosterGrid';
import Legend from '../components/roster/Legend';
import MonthPicker from '../components/roster/MonthPicker';
import ConflictPanel from '../components/roster/ConflictPanel';
import BackupSuggestions from '../components/roster/BackupSuggestions';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../hooks/useToast';
import { downloadCsv } from '../utils/csv';

const viewNames = ['Company','Pod','Brand','Process','Employee'];

export default function Roster() {
  const [searchParams] = useSearchParams();
  const employees=useData(api.getEmployees); const pods=useData(api.getPods); const brands=useData(api.getBrands);
  const processes=useData(api.getProcesses); const assignments=useData(api.getAssignments); const rules=useData(api.getCoverageRules);
  const holidays=useData(api.getHolidays); const leaves=useData(api.getLeaves); const comp=useData(api.getCompOffs); const saved=useData(api.getRosterEntries);
  const roster=useRoster({rosterEntries:saved.data||[]});
  const [view,setView]=useState('Company'); const [editCell,setEditCell]=useState(null);
  const { toast } = useToast();
  const [podFilter,setPodFilter]=useState('');
  const [brandFilter,setBrandFilter]=useState('');
  const [processFilter,setProcessFilter]=useState('');
  const [statusFilter,setStatusFilter]=useState('');
  const [employeeSearch,setEmployeeSearch]=useState('');
  const days=useMemo(()=>getDaysInMonth(roster.month),[roster.month]);
  const setRosterEntries=roster.setEntries;
  const setRosterMonth=roster.setMonth;
  const requestedDate = searchParams.get('date');
  const visibleEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();
    return (employees.data || []).filter((employee) => {
      if (podFilter && employee.pod !== podFilter) return false;
      if (query && !employee.name.toLowerCase().includes(query)) return false;
      if (brandFilter || processFilter) {
        const hasAssignment = (assignments.data || []).some((assignment) =>
          assignment.employee === employee.id &&
          (!brandFilter || assignment.brand === brandFilter) &&
          (!processFilter || assignment.process === processFilter),
        );
        if (!hasAssignment) return false;
      }
      if (statusFilter && !roster.entries.some((entry) => entry.employee === employee.id && entry.status === statusFilter)) return false;
      return true;
    });
  }, [employees.data, podFilter, employeeSearch, brandFilter, processFilter, statusFilter, assignments.data, roster.entries]);

  useEffect(() => {
    if (!saved.loading && saved.data) setRosterEntries(saved.data);
  }, [saved.loading, saved.data, setRosterEntries]);

  useEffect(() => {
    if (requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      setRosterMonth(requestedDate.slice(0, 7));
    }
  }, [requestedDate, setRosterMonth]);

  async function generate(){
    const data={employees:employees.data||[],pods:pods.data||[],brands:brands.data||[],processes:processes.data||[],assignments:assignments.data||[],coverageRules:rules.data||[],holidays:holidays.data||[],leaves:leaves.data||[],compOffs:comp.data||[]};
    try {
      await roster.generate(data);
      toast.success('Roster generated and validated');
    } catch(error) {
      toast.error(error instanceof Error?error.message:'Unable to generate roster.');
    }
  }
  async function saveEntry(status){
    if(!editCell)return;
    const next=roster.entries.map(e=>e.employee===editCell.employee.id&&e.date===editCell.date?{...e,status}:{...e});
    try {
      await api.saveRosterEntries(next);
      roster.setEntries(next);
      const data={employees:employees.data||[],pods:pods.data||[],brands:brands.data||[],processes:processes.data||[],assignments:assignments.data||[],coverageRules:rules.data||[],holidays:holidays.data||[],leaves:leaves.data||[],compOffs:comp.data||[],rosterEntriesOverride:next};
      roster.validate(data);setEditCell(null);toast.success('Roster cell updated');
    } catch(error) {
      toast.error(error instanceof Error?error.message:'Unable to update roster cell.');
    }
  }
  async function applySuggestion(suggestion){
    const next=applyBackupSuggestion(roster.entries,suggestion);
    try {
      await api.saveRosterEntries(next);
      roster.setEntries(next);
      roster.validate({employees:employees.data||[],pods:pods.data||[],brands:brands.data||[],processes:processes.data||[],assignments:assignments.data||[],coverageRules:rules.data||[],holidays:holidays.data||[],leaves:leaves.data||[],compOffs:comp.data||[],rosterEntriesOverride:next});
      toast.success('Backup applied');
    } catch(error) {
      toast.error(error instanceof Error?error.message:'Unable to apply backup.');
    }
  }

  const suggestions=useMemo(()=>getBackupSuggestions({conflict:roster.conflicts.find(i=>i.severity==='error'),employees:employees.data||[],assignments:assignments.data||[],pods:pods.data||[],rosterEntries:roster.entries}),[roster.conflicts,roster.entries,employees.data,assignments.data,pods.data]);
  const jumpTo=(conflict)=>{const employee=(employees.data||[]).find(e=>e.id===conflict.affectedEmployees?.[0]);if(employee&&conflict.date)setEditCell({employee,date:conflict.date,status:roster.entries.find(e=>e.employee===employee.id&&e.date===conflict.date)?.status||'working'});}

  if([employees,pods,brands,processes,assignments,rules,holidays,leaves,comp,saved].some(hook=>hook.loading))return <Loading label="Loading roster data..."/>;
  const podEmployees=(podId)=>(visibleEmployees||[]).filter(e=>e.pod===podId);
  const jumpToToday=()=>{
    const current=new Date();
    const today=`${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,'0')}-${String(current.getDate()).padStart(2,'0')}`;
    roster.setMonth(today.slice(0,7));
    window.setTimeout(()=>document.getElementById(`roster-date-${today}`)?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'}),50);
  };
  const exportRoster=()=>{
    let exportEmployees=visibleEmployees;
    if(view==='Brand'){
      const visibleBrandIds=(brands.data||[]).filter(brand=>!brandFilter||brand.id===brandFilter).map(brand=>brand.id);
      const visibleProcessIds=(processes.data||[]).filter(process=>visibleBrandIds.includes(process.brand)&&(!processFilter||process.id===processFilter)).map(process=>process.id);
      const employeeIds=new Set((assignments.data||[]).filter(item=>visibleBrandIds.includes(item.brand)&&visibleProcessIds.includes(item.process)).map(item=>item.employee));
      exportEmployees=visibleEmployees.filter(employee=>employeeIds.has(employee.id));
    }
    if(view==='Process'){
      const visibleProcessIds=(processes.data||[]).filter(process=>(!processFilter||process.id===processFilter)&&(!brandFilter||process.brand===brandFilter)).map(process=>process.id);
      const employeeIds=new Set((assignments.data||[]).filter(item=>visibleProcessIds.includes(item.process)).map(item=>item.employee));
      exportEmployees=visibleEmployees.filter(employee=>employeeIds.has(employee.id));
    }
    const dates=getDaysInMonth(roster.month);
    const statusByEmployeeDate=new Map(roster.entries.filter(entry=>entry.date.startsWith(`${roster.month}-`)).map(entry=>[`${entry.employee}|${entry.date}`,entry.status]));
    const headers=['employee',...dates];
    const rows=exportEmployees.map(employee=>({
      employee:employee.name,
      ...Object.fromEntries(dates.map(date=>[date,statusByEmployeeDate.get(`${employee.id}|${date}`)||'working'])),
    }));
    downloadCsv(`roster-${roster.month}-${view.toLowerCase()}.csv`,rows,headers);
    toast.info(`Exported ${exportEmployees.length} employees for ${roster.month}`);
  };
  return <div className="space-y-5"><PageHeader title="Roster" description="Plan coverage and edit employee schedules."><Button variant="secondary" onClick={exportRoster}><Download size={15}/> Export CSV</Button></PageHeader>
    <div className="sticky top-[68px] z-20 -mx-4 space-y-3 border-y border-border/70 bg-background/90 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">{viewNames.map(name=><button type="button" key={name} onClick={()=>setView(name)} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${view===name?'bg-active text-link shadow-sm':'text-text-muted hover:bg-hover'}`}>{name}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><MonthPicker value={roster.month} onChange={roster.setMonth}/><Button variant="secondary" onClick={jumpToToday}><CalendarDays size={15}/> Today</Button><Button onClick={generate} disabled={roster.generating}>{roster.generating?<Loading/>:<><WandSparkles size={16}/> Generate</>}</Button></div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <label className="flex h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-text-muted focus-within:border-link sm:col-span-2 lg:col-span-1"><Search size={14}/><input value={employeeSearch} onChange={event=>setEmployeeSearch(event.target.value)} placeholder="Search employee" className="min-w-0 flex-1 border-0 bg-transparent text-xs outline-none focus:ring-0"/></label>
        <select aria-label="Filter by pod" value={podFilter} onChange={event=>setPodFilter(event.target.value)} className="h-9 rounded-xl border border-border bg-card px-3 text-xs"><option value="">All pods</option>{(pods.data||[]).map(pod=><option key={pod.id} value={pod.id}>{pod.name}</option>)}</select>
        <select aria-label="Filter by brand" value={brandFilter} onChange={event=>{setBrandFilter(event.target.value);setProcessFilter('')}} className="h-9 rounded-xl border border-border bg-card px-3 text-xs"><option value="">All brands</option>{(brands.data||[]).map(brand=><option key={brand.id} value={brand.id}>{brand.name}</option>)}</select>
        <select aria-label="Filter by process" value={processFilter} onChange={event=>setProcessFilter(event.target.value)} className="h-9 rounded-xl border border-border bg-card px-3 text-xs"><option value="">All processes</option>{(processes.data||[]).filter(process=>!brandFilter||process.brand===brandFilter).map(process=><option key={process.id} value={process.id}>{process.name}</option>)}</select>
        <select aria-label="Filter by status" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)} className="h-9 rounded-xl border border-border bg-card px-3 text-xs"><option value="">All statuses</option>{['working','weekly_off','public_holiday','leave','comp_off'].map(status=><option key={status} value={status}>{status.replace('_',' ')}</option>)}</select>
      </div>
    </div>
    <AnimatePresence mode="wait" initial={false}>
    <motion.div
      key={view}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.18 }}
      className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]"
    ><div className="space-y-5">
      {view==='Company'&&<Card title="Company schedule" action={<Legend/>}><div className="p-3"><RosterGrid employees={visibleEmployees} days={days} entries={roster.entries} conflicts={roster.conflicts} onEdit={(employee,date,status)=>setEditCell({employee,date,status})}/></div></Card>}
      {view==='Pod'&&<div className="space-y-4">{(pods.data||[]).filter(pod=>!podFilter||pod.id===podFilter).map(pod=><Card key={pod.id} title={pod.name}><div className="p-3"><RosterGrid employees={podEmployees(pod.id)} days={days} entries={roster.entries} conflicts={roster.conflicts} onEdit={(employee,date,status)=>setEditCell({employee,date,status})}/></div></Card>)}</div>}
      {view==='Brand'&&<div className="space-y-4">{(brands.data||[]).filter(brand=>!brandFilter||brand.id===brandFilter).map(brand=>{const processIds=[...new Set((processes.data||[]).filter(p=>p.brand===brand.id&&(!processFilter||p.id===processFilter)).map(p=>p.id))];const assignedIds=[...new Set((assignments.data||[]).filter(a=>a.brand===brand.id).map(a=>a.employee))];return <Card key={brand.id} title={brand.name}><div className="space-y-3 p-3"><RosterGrid employees={visibleEmployees.filter(e=>assignedIds.includes(e.id))} days={days} entries={roster.entries} conflicts={roster.conflicts} onEdit={(employee,date,status)=>setEditCell({employee,date,status})}/>{processIds.map(processId=>{const rule=(rules.data||[]).find(r=>r.brand===brand.id&&r.process===processId);const process=(processes.data||[]).find(p=>p.id===processId);return <div key={processId} className="overflow-x-auto"><div className="flex min-w-[700px] items-center gap-2 border-t border-border pt-3"><div className="w-44 text-xs font-bold">{process?.name||processId}</div>{days.map(day=>{const required=isCoverageRequired(rule,day,holidays.data||[]);const available=(assignments.data||[]).filter(a=>a.brand===brand.id&&a.process===processId&&roster.entries.find(e=>e.employee===a.employee&&e.date===day)?.status==='working').length;return <div key={day} title={`${available}/${rule?.min_staff||0} staff`} className={`grid h-9 min-w-10 place-items-center rounded-md text-[11px] font-bold ${!required?'bg-hover text-text-muted':available>=((rule?.min_staff||0))?'bg-working-bg text-working-text':'bg-error-bg text-error-text'}`}>{required?`${available}/${rule?.min_staff||0}`:'-'}</div>})}</div></div>})}</div></Card>})}</div>}
      {view==='Process'&&<div className="space-y-4">{(processes.data||[]).filter(process=>(!processFilter||process.id===processFilter)&&(!brandFilter||process.brand===brandFilter)).map(process=>{const employeeIds=[...new Set((assignments.data||[]).filter(a=>a.process===process.id).map(a=>a.employee))];return <Card key={process.id} title={`${brandMap(brands.data||[],process.brand)} · ${process.name}`}><div className="p-3"><RosterGrid employees={visibleEmployees.filter(e=>employeeIds.includes(e.id))} days={days} entries={roster.entries} conflicts={roster.conflicts} onEdit={(employee,date,status)=>setEditCell({employee,date,status})}/></div></Card>})}</div>}
      {view==='Employee'&&<Card title="Employee schedules" action={<Legend/>}><div className="p-3"><RosterGrid employees={visibleEmployees} days={days} entries={roster.entries} conflicts={roster.conflicts} onEdit={(employee,date,status)=>setEditCell({employee,date,status})}/></div></Card>}
    </div><div className="space-y-5"><ConflictPanel conflicts={roster.conflicts} employees={employees.data||[]} onJump={jumpTo}/><BackupSuggestions suggestions={suggestions} onApply={applySuggestion}/></div></motion.div>
    </AnimatePresence>
    <Modal open={Boolean(editCell)} title={editCell?`Edit ${editCell.employee.name} · ${editCell.date}`:''} onClose={()=>setEditCell(null)}><div className="grid grid-cols-2 gap-2">{['working','weekly_off','public_holiday','leave','comp_off'].map(status=><button type="button" key={status} onClick={()=>saveEntry(status)} className={`rounded-lg border border-border px-3 py-3 text-sm font-semibold ${editCell?.status===status?'border-link-border bg-active text-link':'hover:bg-hover'}`}>{status.replace('_',' ')}</button>)}</div></Modal>
  </div>;
}

function brandMap(brands,id){return brands.find(b=>b.id===id)?.name||id;}
