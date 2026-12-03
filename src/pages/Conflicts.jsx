import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as api from '../services/api';
import { useData } from '../hooks/useData';
import { DEFAULT_MONTH } from '../data/constants';
import { generateRoster } from '../utils/generator';
import Loading from '../components/ui/Loading';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import PageHeader from '../components/ui/PageHeader';
import { downloadCsv } from '../utils/csv';
import { useToast } from '../hooks/useToast';

export default function Conflicts() {
  const employees = useData(api.getEmployees);
  const brands = useData(api.getBrands);
  const processes = useData(api.getProcesses);
  const assignments = useData(api.getAssignments);
  const rules = useData(api.getCoverageRules);
  const holidays = useData(api.getHolidays);
  const leaves = useData(api.getLeaves);
  const comp = useData(api.getCompOffs);
  const roster = useData(api.getRosterEntries);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [expandedGroups, setExpandedGroups] = useState(() => new Set());
  const [preferencesExpanded, setPreferencesExpanded] = useState(false);

  const conflicts = useMemo(() => {
    if ([employees, brands, processes, assignments, rules, holidays, leaves, comp, roster].some((hook) => hook.loading)) return [];
    return generateRoster({
      month: DEFAULT_MONTH,
      employees: employees.data || [],
      brands: brands.data || [],
      processes: processes.data || [],
      assignments: assignments.data || [],
      coverageRules: rules.data || [],
      holidays: holidays.data || [],
      leaves: leaves.data || [],
      compOffs: comp.data || [],
    }).conflicts;
  }, [employees, brands, processes, assignments, rules, holidays, leaves, comp, roster]);

  if ([employees, brands, processes, assignments, rules, holidays, leaves, comp, roster].some((hook) => hook.loading)) {
    return <Loading />;
  }

  const sorted = [...conflicts].sort((a, b) =>
    a.severity !== b.severity ? (a.severity === 'error' ? -1 : 1) : a.date.localeCompare(b.date),
  );
  const groups = new Map();
  sorted.forEach((conflict) => {
    const key = conflict.groupKey || `${conflict.date}|${conflict.brand}|${conflict.process}`;
    if (!groups.has(key)) groups.set(key, { key, items: [] });
    groups.get(key).items.push(conflict);
  });
  const allGroups = [...groups.values()];
  const preferenceGroups = allGroups.filter((group) =>
    group.items.every((item) => item.severity === 'warning' && item.type === 'preference'),
  );
  const rootGroups = allGroups.filter((group) => !preferenceGroups.includes(group));
  const brandNames = new Map((brands.data || []).map((brand) => [brand.id, brand.name]));
  const processNames = new Map((processes.data || []).map((process) => [process.id, process.name]));

  function toggleGroup(key) {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function exportConflicts() {
    const rows = conflicts.map((conflict) => ({
      date: conflict.date,
      brand: brandNames.get(conflict.brand) || conflict.brand,
      process: processNames.get(conflict.process) || conflict.process,
      severity: conflict.severity,
      type: conflict.type,
      reason: conflict.reason,
    }));
    downloadCsv('conflicts.csv', rows, ['date', 'brand', 'process', 'severity', 'type', 'reason']);
    toast.info(`Exported ${rows.length} conflicts`);
  }

  function renderGroup(group) {
    const expanded = expandedGroups.has(group.key);
    const first = group.items[0];
    const brand = brandNames.get(first.brand) || first.brand;
    const process = processNames.get(first.process) || first.process;

    return (
      <motion.div
        key={group.key}
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18 }}
      >
        <Card className="overflow-hidden">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => toggleGroup(group.key)}
            className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-hover"
          >
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${group.items.some((item) => item.severity === 'error') ? 'bg-error-text' : 'bg-warning-text'}`} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">{first.date} · {brand}</span>
              <span className="mt-0.5 block truncate text-xs text-text-muted">{process} · {group.items.length} issue{group.items.length === 1 ? '' : 's'}</span>
            </span>
            <motion.span
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: 0.18 }}
              className="shrink-0 text-text-muted"
            >
              <ChevronDown size={17} />
            </motion.span>
          </button>
          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                className="overflow-hidden"
              >
                <div className="space-y-2 border-t border-border px-4 py-3">
                  {group.items.map((item) => (
                    <p key={item.id} className="text-sm text-text-muted">
                      <span className="font-semibold text-text">{item.severity === 'warning' ? 'Warning' : 'Error'}:</span> {item.reason}
                    </p>
                  ))}
                  <button
                    type="button"
                    onClick={() => navigate(`/roster?date=${first.date}`)}
                    className="inline-flex items-center gap-1 rounded-md py-1 text-xs font-bold text-link hover:text-primary-dark"
                  >
                    Open roster <ArrowUpRight size={14} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Conflicts & Validation" description="Review coverage gaps and roster warnings." eyebrow="December 2026 roster">
        <Button variant="secondary" onClick={exportConflicts}><Download size={15} /> Export conflicts</Button>
        <Button onClick={() => navigate('/roster')}>Open roster</Button>
      </PageHeader>
      {allGroups.length === 0 ? (
        <Card><div className="p-8 text-center text-sm text-text-muted">No conflicts detected.</div></Card>
      ) : (
        <>
          <div className="space-y-3">
            <AnimatePresence initial={false}>{rootGroups.map(renderGroup)}</AnimatePresence>
          </div>
          {preferenceGroups.length > 0 && (
            <Card className="overflow-hidden">
              <button
                type="button"
                aria-expanded={preferencesExpanded}
                onClick={() => setPreferencesExpanded((expanded) => !expanded)}
                className="flex w-full items-center justify-between px-5 py-4 text-sm font-bold hover:bg-hover"
              >
                Preference warnings ({preferenceGroups.length})
                <motion.span animate={{ rotate: preferencesExpanded ? 180 : 0 }} transition={{ duration: 0.18 }}>
                  <ChevronDown size={16} className="text-text-muted" />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {preferencesExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="overflow-hidden border-t border-border"
                  >
                    <div className="space-y-3 p-3">
                      <AnimatePresence initial={false}>{preferenceGroups.map(renderGroup)}</AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
