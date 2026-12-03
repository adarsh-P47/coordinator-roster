import { AlertTriangle, CalendarPlus, RotateCcw, UserPlus } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';

export default function QuickActions({ onAddLeave, onAddEmployee, onViewConflicts, onReset }) {
  return (
    <Card title="Quick actions">
      <div className="flex flex-wrap gap-2 p-4">
        <Button variant="secondary" onClick={onAddLeave}><CalendarPlus size={15} /> Add leave</Button>
        <Button variant="secondary" onClick={onAddEmployee}><UserPlus size={15} /> Add employee</Button>
        <Button variant="secondary" onClick={onViewConflicts}><AlertTriangle size={15} /> View conflicts</Button>
        <Button variant="ghost" onClick={onReset}><RotateCcw size={15} /> Reset sample data</Button>
      </div>
    </Card>
  );
}
