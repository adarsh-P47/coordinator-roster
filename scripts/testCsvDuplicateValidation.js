import assert from 'node:assert/strict';
import { hasEarlierDuplicate } from '../src/utils/csvValidation.js';

function duplicateRows(rows, getKey) {
  return rows.flatMap((row, index) => (
    hasEarlierDuplicate(rows.slice(0, index), row, getKey) ? [index + 1] : []
  ));
}

const uniqueEmployees = Array.from({ length: 20 }, (_, index) => ({
  name: `Employee ${String(index + 1).padStart(2, '0')}`,
}));
const employeeNameKey = (row) => String(row.name).trim().toLowerCase();
const uniqueDuplicateRows = duplicateRows(uniqueEmployees, employeeNameKey);
assert.deepEqual(uniqueDuplicateRows, []);
console.log(`20 unique employee rows: ${uniqueDuplicateRows.length} duplicate rows`);

const duplicateEmployees = [...uniqueEmployees, { name: '  eMPLOYEE 01  ' }];
const repeatedEmployeeRows = duplicateRows(duplicateEmployees, employeeNameKey);
assert.deepEqual(repeatedEmployeeRows, [21]);
console.log(`One repeated employee row: duplicate row(s) ${repeatedEmployeeRows.join(', ')}`);

const leaves = [
  { employee: 'Aarav Sharma', date: '2026-12-01' },
  { employee: 'Aarav Sharma', date: '2026-12-02' },
  { employee: '  aarav sharma ', date: '2026-12-01' },
];
const leaveDuplicateRows = duplicateRows(
  leaves,
  (row) => `${String(row.employee).trim().toLowerCase()}|${row.date}`,
);
assert.deepEqual(leaveDuplicateRows, [3]);

const holidays = [
  { date: '2026-12-25', name: 'Christmas' },
  { date: '2026-12-26', name: 'Holiday' },
  { date: '2026-12-25', name: 'Different name, same date' },
];
const holidayDuplicateRows = duplicateRows(holidays, (row) => row.date);
assert.deepEqual(holidayDuplicateRows, [3]);
console.log('Leave duplicates: same employee and date only; holiday duplicates: same date only');
