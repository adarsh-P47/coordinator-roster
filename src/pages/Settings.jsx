import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import * as api from '../services/api';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import PageHeader from '../components/ui/PageHeader';
import { useToast } from '../hooks/useToast';
import { downloadCsv } from '../utils/csv';

export default function Settings(){
  const [confirm,setConfirm]=useState(false);
  const [exporting,setExporting]=useState(false);
  const { toast } = useToast();
  async function exportAllData(){
    setExporting(true);
    try {
      const [pods,employees,brands,processes,assignments,coverageRules,holidays,leaves,compOffs,rosterEntries]=await Promise.all([
        api.getPods(),api.getEmployees(),api.getBrands(),api.getProcesses(),api.getAssignments(),
        api.getCoverageRules(),api.getHolidays(),api.getLeaves(),api.getCompOffs(),api.getRosterEntries(),
      ]);
      const exports=[
        ['pods.csv',pods,['id','name','lead']],
        ['employees.csv',employees,['id','name','pod','preferred_weekly_off','weekly_offs_per_week']],
        ['brands.csv',brands,['id','name']],
        ['processes.csv',processes,['id','name','brand']],
        ['assignments.csv',assignments,['id','employee','brand','process']],
        ['coverage_rules.csv',coverageRules,['id','brand','process','calendar_type','min_staff','weekday_overrides']],
        ['holidays.csv',holidays,['id','date','name']],
        ['leaves.csv',leaves,['id','employee','date','status']],
        ['comp_offs.csv',compOffs,['id','employee','date']],
        ['roster_entries.csv',rosterEntries,['id','employee','date','status']],
      ];
      exports.forEach(([filename,rows,columns])=>downloadCsv(filename,rows,columns));
      toast.success('Downloaded all 10 CSV files');
    } catch(error) {
      toast.error(error instanceof Error?error.message:'Unable to export CSV data.');
    } finally {
      setExporting(false);
    }
  }
  async function reset(){
    try {
      await api.resetSampleData();
      setConfirm(false);
      toast.success('Sample data reset');
    } catch(error) {
      toast.error(error instanceof Error?error.message:'Unable to reset sample data.');
    }
  }
  return <div className="space-y-5"><PageHeader title="Settings" description="Application demo and local data controls."/><Card title="Sample data"><div className="flex flex-wrap items-center justify-between gap-4 p-5"><div><h3 className="font-semibold">Reset browser data</h3><p className="mt-1 text-sm text-text-muted">Restore all seed employees, rules, leaves and rosters.</p></div><Button variant="danger" onClick={()=>setConfirm(true)}><RotateCcw size={16}/> Reset sample data</Button></div></Card><Card title="Data export"><div className="flex flex-wrap items-center justify-between gap-4 p-5"><div><h3 className="font-semibold">Download all data as CSV</h3><p className="mt-1 text-sm text-text-muted">Download one CSV file for each of the 10 database tables.</p></div><Button onClick={exportAllData} disabled={exporting}><Download size={16}/>{exporting?'Preparing exports...':'Download all data as CSV'}</Button></div></Card><ConfirmDialog open={confirm} title="Reset sample data" description="This deletes local demo changes and restores the original sample dataset." confirmLabel="Reset data" danger onClose={()=>setConfirm(false)} onConfirm={reset}/></div>;
}
