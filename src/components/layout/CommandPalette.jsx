import { useMemo, useState } from 'react';
import { Building2, Search, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as api from '../../services/api';
import { useData } from '../../hooks/useData';
import Modal from '../ui/Modal';

const pages = [
  { label: 'Overview', path: '/', keywords: 'dashboard home' },
  { label: 'Roster', path: '/roster', keywords: 'schedule calendar planning' },
  { label: 'Conflicts & Validation', path: '/conflicts', keywords: 'errors warnings' },
  { label: 'Employees', path: '/employees', keywords: 'team people staff' },
  { label: 'Brands & Processes', path: '/brands', keywords: 'clients operations' },
  { label: 'Pods', path: '/pods', keywords: 'teams leads' },
  { label: 'Coverage Rules', path: '/rules', keywords: 'staffing calendars' },
  { label: 'Leaves & Holidays', path: '/leaves', keywords: 'time off comp off' },
  { label: 'Settings', path: '/settings', keywords: 'preferences data' },
];

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const employees = useData(api.getEmployees);
  const brands = useData(api.getBrands);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const pageResults = pages
      .filter((page) => !normalized || `${page.label} ${page.keywords}`.toLowerCase().includes(normalized))
      .map((page) => ({ ...page, type: 'Page' }));
    const employeeResults = (employees.data || [])
      .filter((employee) => normalized && employee.name.toLowerCase().includes(normalized))
      .slice(0, 5)
      .map((employee) => ({ label: employee.name, path: '/employees', type: 'Employee', icon: Users }));
    const brandResults = (brands.data || [])
      .filter((brand) => normalized && brand.name.toLowerCase().includes(normalized))
      .slice(0, 5)
      .map((brand) => ({ label: brand.name, path: '/brands', type: 'Brand', icon: Building2 }));
    return [...pageResults, ...employeeResults, ...brandResults].slice(0, 12);
  }, [brands.data, employees.data, query]);

  function choose(path) {
    navigate(path);
    setQuery('');
    onClose();
  }

  return (
    <Modal open={open} title="Command palette" onClose={onClose}>
      <div className="mb-3 flex items-center gap-2 rounded-xl border border-border bg-background px-3 focus-within:border-link">
        <Search size={16} className="text-text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) choose(results[0].path);
          }}
          placeholder="Search pages, employees, brands..."
          className="h-11 min-w-0 flex-1 border-0 bg-transparent text-sm outline-none focus:ring-0"
        />
        <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] text-text-muted">ESC</kbd>
      </div>
      <div className="max-h-[55vh] space-y-1 overflow-y-auto">
        {results.map((result) => {
          const Icon = result.icon || Search;
          return (
            <button
              type="button"
              key={`${result.type}-${result.label}`}
              onClick={() => choose(result.path)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-hover focus-visible:bg-hover"
            >
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-active text-link"><Icon size={16} /></span>
              <span className="flex-1 text-sm font-semibold">{result.label}</span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-text-muted">{result.type}</span>
            </button>
          );
        })}
        {results.length === 0 && <p className="p-5 text-center text-sm text-text-muted">No matching pages or records.</p>}
      </div>
    </Modal>
  );
}
