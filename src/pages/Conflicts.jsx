import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as api from '../services/api';
import { useData } from '../hooks/useData';
import { DEFAULT_MONTH } from '../data/constants';
import { generateRoster } from '../utils/generator';
import Loading from '../components/ui/Loading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import PageHeader from '../components/ui/PageHeader';
import { Download } from 'lucide-react';
import { downloadCsv } from '../utils/csv';
import { useToast } from '../hooks/useToast';

export default function Conflicts(){
  const employees=useData(api.getEmployees);const brands=useData(api.getBrands);const processes=useData(api.getProcesses);
  const assignments=useData(api.getAssignments);const rules=useData(api.getCoverageRules);const holidays=useData(api.getHolidays);
  const leaves=useData(api.getLeaves);const comp=useData(api.getCompOffs);const roster=useData(api.getRosterEntries);const navigate=useNavigate();
  const { toast } = useToast();
  const conflicts=useMemo(()=>{
    if([employees,brands,processes,assignments,rules,holidays,leaves,comp,roster].some(h=>h.loading))return [];
    return generateRoster({month:DEFAULT_MONTH,employees:employees.data||[],brands:brands.data||[],processes:processes.data||[],assignments:assignments.data||[],coverageRules:rules.data||[],holidays:holidays.data||[],leaves:leaves.data||[],compOffs:comp.data||[]}).conflicts;
  },[employees,brands,processes,assignments,rules,holidays,leaves,comp,roster]);
  if([employees,brands,processes,assignments,rules,holidays,leaves,comp,roster].some(h=>h.loading))return <Loading />;
  const sorted=[...conflicts].sort((a,b)=>a.severity!==b.severity?(a.severity==='error'?-1:1):a.date.localeCompare(b.date));
  const groups=new Map();sorted.forEach(i=>{const key=i.groupKey||`${i.date}|${i.brand}|${i.process}`;if(!groups.has(key))groups.set(key,{key,items:[]});groups.get(key).items.push(i)});
  const all=[...groups.values()];
  const preferenceGroups=all.filter(group=>group.items.every(item=>item.severity==='warning'&&item.type==='preference'));
  const rootGroups=all.filter(group=>!preferenceGroups.includes(group));
  const brandNames=new Map((brands.data||[]).map(brand=>[brand.id,brand.name]));
  const processNames=new Map((processes.data||[]).map(process=>[process.id,process.name]));
  const exportConflicts=()=>{
    const rows=conflicts.map(conflict=>({
      date:conflict.date,
      brand:brandNames.get(conflict.brand)||conflict.brand,
      process:processNames.get(conflict.process)||conflict.process,
      severity:conflict.severity,
      type:conflict.type,
      reason:conflict.reason,
    }));
    downloadCsv('conflicts.csv',rows,['date','brand','process','severity','type','reason']);
    toast.info(`Exported ${rows.length} conflicts`);
  };
  const renderGroup=(group)=><Card key={group.key}><button type="button" onClick={()=>navigate('/roster')} className="block w-full p-5 text-left hover:bg-hover"><div className="mb-2 flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${group.items.some(i=>i.severity==='error')?'bg-error-text':'bg-warning-text'}`}/><span className="text-sm font-bold">{group.items[0].date} · {group.items[0].brand}</span></div><div className="space-y-1">{group.items.map(item=><p key={item.id} className="text-sm text-text-muted">{item.severity==='warning'?'Warning':'Error'}: {item.reason}</p>)}</div></button></Card>;
  return <div className="space-y-5"><PageHeader title="Conflicts & Validation" description="Review coverage gaps and roster warnings." eyebrow="December 2026 roster"><Button variant="secondary" onClick={exportConflicts}><Download size={15}/> Export conflicts</Button><Button onClick={()=>navigate('/roster')}>Open roster</Button></PageHeader>{groups.size===0?<Card><div className="p-8 text-center text-sm text-text-muted">No conflicts detected.</div></Card>:<><div className="space-y-3">{rootGroups.map(renderGroup)}</div>{preferenceGroups.length>0&&<details className="rounded-xl border border-border bg-card"><summary className="cursor-pointer px-5 py-4 text-sm font-bold">Preference warnings ({preferenceGroups.length})</summary><div className="space-y-3 border-t border-border p-3">{preferenceGroups.map(renderGroup)}</div></details>}</>}</div>;
}
