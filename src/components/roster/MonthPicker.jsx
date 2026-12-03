import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../ui/Button';

export default function MonthPicker({ value, onChange }) {
  const shift = (amount) => {
    const [year, month] = value.split('-').map(Number);
    const date = new Date(year, month - 1 + amount, 1);
    onChange(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  };
  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" className="px-2.5" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={16} /></Button>
      <input
        type="month"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-lg border border-border px-3 text-sm outline-none focus:border-link-border"
      />
      <Button variant="secondary" className="px-2.5" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={16} /></Button>
    </div>
  );
}
