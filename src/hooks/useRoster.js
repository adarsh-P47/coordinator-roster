import { useCallback, useState } from 'react';
import { DEFAULT_MONTH } from '../data/constants';
import { generateRoster } from '../utils/generator';
import { validateRoster } from '../utils/validator';

export function useRoster(initialData = null) {
  const [month, setMonth] = useState(DEFAULT_MONTH);
  const [entries, setEntries] = useState(initialData?.rosterEntries || []);
  const [conflicts, setConflicts] = useState([]);
  const [generating, setGenerating] = useState(false);

  const generate = useCallback(async (data) => {
    if (!data) return;
    setGenerating(true);
    const result = generateRoster({ month, ...data });
    setEntries(result.entries);
    setConflicts(result.conflicts);
    setGenerating(false);
  }, [month]);

  const validate = useCallback((data) => {
    if (!data) return [];
    const result = validateRoster({ month, ...data, rosterEntries: data.rosterEntriesOverride || entries });
    setConflicts(result);
    return result;
  }, [entries, month]);

  const updateEntry = useCallback((employee, date, status) => {
    setEntries((current) => {
      const found = current.some((entry) => entry.employee === employee && entry.date === date);
      if (!found) return [...current, { id: `roster-${month}-${employee}-${date}`, employee, date, status }];
      return current.map((entry) =>
        entry.employee === employee && entry.date === date ? { ...entry, status } : entry,
      );
    });
  }, [month]);

  return { month, setMonth, entries, setEntries, conflicts, setConflicts, generating, generate, validate, updateEntry };
}
