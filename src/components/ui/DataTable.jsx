import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, Edit3, Search, Trash2 } from 'lucide-react';
import EmptyState from './EmptyState';

function getBadgeClass(key, value) {
  if (key === 'status') {
    if (value === 'approved' || value === 'active') return 'bg-working-bg text-working-text';
    if (value === 'pending') return 'bg-warning-bg text-warning-text';
    if (value === 'rejected') return 'bg-error-bg text-error-text';
    if (value === 'working') return 'bg-working-bg text-working-text';
    if (value === 'leave') return 'bg-leave-bg text-leave-text';
    if (value === 'comp_off') return 'bg-comp_off-bg text-comp_off-text';
    if (value === 'weekly_off') return 'bg-weekly_off-bg text-weekly_off-text';
    if (value === 'public_holiday') return 'bg-public_holiday-bg text-public_holiday-text';
  }
  if (key === 'calendar_type') {
    if (value === '365_days') return 'bg-accent-sky-bg text-accent-sky-fg';
    if (value === 'daily_except_holidays') return 'bg-accent-teal-bg text-accent-teal-fg';
    if (value === 'sundays_and_holidays_off') return 'bg-accent-indigo-bg text-accent-indigo-fg';
  }
  return '';
}

function formatValue(value) {
  if (typeof value !== 'string') return value ?? '—';
  return value.replaceAll('_', ' ');
}

export default function DataTable({ columns = [], rows = [], onEdit, onDelete, emptyTitle, animateRows = false }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: '', direction: 'asc' });

  const displayedRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const filtered = rows.filter((row) =>
      !normalized || columns.some((column) => {
        const rawValue = row[column.key];
        const rendered = typeof column.render === 'function' ? column.render(row) : rawValue;
        return `${rawValue ?? ''} ${rendered ?? ''}`.toLowerCase().includes(normalized);
      }),
    );
    if (!sort.key) return filtered;
    return [...filtered].sort((a, b) => {
      const left = a[sort.key] ?? '';
      const right = b[sort.key] ?? '';
      const comparison = typeof left === 'number' && typeof right === 'number'
        ? left - right
        : String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: 'base' });
      return sort.direction === 'asc' ? comparison : -comparison;
    });
  }, [columns, query, rows, sort]);

  if (!rows.length) return <EmptyState title={emptyTitle || 'Nothing here yet'} description="Add a record or restore sample data." />;

  function toggleSort(key) {
    setSort((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }

  function renderRow(row) {
    const Row = animateRows ? motion.tr : 'tr';
    const motionProps = animateRows
      ? {
        layout: true,
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.18 },
      }
      : {};

    return (
      <Row key={row.id} {...motionProps} className="transition-colors hover:bg-hover/70">
        {columns.map((column) => {
          const rawValue = row[column.key];
          const badgeClass = getBadgeClass(column.key, rawValue);
          return (
            <td key={column.key} className="px-4 py-3.5 text-text">
              {typeof column.render === 'function'
                ? column.render(row)
                : badgeClass
                  ? <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${badgeClass}`}>{formatValue(rawValue)}</span>
                  : formatValue(rawValue)}
            </td>
          );
        })}
        {(onEdit || onDelete) && (
          <td className="sticky right-0 bg-card px-4 py-2 text-right">
            <div className="inline-flex gap-1">
              {onEdit && <button type="button" title={`Edit ${row.name || row.id}`} aria-label={`Edit ${row.name || row.id}`} onClick={() => onEdit(row)} className="rounded-lg p-2 text-text-muted transition hover:bg-active hover:text-link"><Edit3 size={15} /></button>}
              {onDelete && <button type="button" title={`Delete ${row.name || row.id}`} aria-label={`Delete ${row.name || row.id}`} onClick={() => onDelete(row)} className="rounded-lg p-2 text-text-muted transition hover:bg-danger-bg hover:text-danger-text"><Trash2 size={15} /></button>}
            </div>
          </td>
        )}
      </Row>
    );
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
        <p className="text-xs font-medium text-text-muted">{displayedRows.length} of {rows.length} records</p>
        <label className="flex h-10 w-full items-center gap-2 rounded-xl border border-border bg-background px-3 text-text-muted focus-within:border-link sm:max-w-xs">
          <Search size={15} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search records..."
            aria-label="Search table records"
            className="w-full border-0 bg-transparent text-sm outline-none focus:ring-0"
          />
        </label>
      </div>
      <div className="max-h-[65vh] overflow-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-border bg-hover text-[10px] uppercase tracking-[0.12em] text-text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" aria-sort={sort.key === column.key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'} className="whitespace-nowrap px-4 py-3 font-bold">
                  <button type="button" onClick={() => toggleSort(column.key)} className="inline-flex items-center gap-1.5 rounded px-0.5 py-0.5 text-left hover:text-text">
                    {column.label}
                    {sort.key === column.key ? (sort.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} className="opacity-50" />}
                  </button>
                </th>
              ))}
              {(onEdit || onDelete) && <th scope="col" className="sticky right-0 whitespace-nowrap bg-hover px-4 py-3 text-right font-bold">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {animateRows ? (
              <AnimatePresence initial={false}>{displayedRows.map(renderRow)}</AnimatePresence>
            ) : displayedRows.map(renderRow)}
            {displayedRows.length === 0 && (
              <tr><td colSpan={columns.length + Number(Boolean(onEdit || onDelete))} className="px-4 py-10 text-center text-sm text-text-muted">No records match “{query}”.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
