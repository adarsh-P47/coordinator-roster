import { Sparkles } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';

export default function BackupSuggestions({ suggestions = [], onApply }) {
  return (
    <Card title="Backup suggestions">
      <div className="space-y-2 p-4">
        {suggestions.length === 0 && <p className="py-5 text-center text-sm text-text-muted">No backup suggestions available.</p>}
        {suggestions.slice(0, 8).map((suggestion) => (
          <div key={suggestion.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold"><Sparkles size={14} className="text-link"/> {suggestion.employeeName}</div>
              <p className="mt-1 text-xs leading-5 text-text-muted">{suggestion.reason}</p>
            </div>
            <Button variant="secondary" className="shrink-0 px-3" onClick={() => onApply?.(suggestion)}>Apply</Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
