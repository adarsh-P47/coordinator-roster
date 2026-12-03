import { seedData } from '../data/seedData';
import { supabase } from './supabaseClient';

const TABLES = {
  pods: 'pods',
  employees: 'employees',
  brands: 'brands',
  processes: 'processes',
  assignments: 'assignments',
  coverageRules: 'coverage_rules',
  holidays: 'holidays',
  leaves: 'leaves',
  compOffs: 'comp_offs',
  rosterEntries: 'roster_entries',
};

const RESET_DELETE_ORDER = [
  'roster_entries',
  'comp_offs',
  'leaves',
  'coverage_rules',
  'assignments',
  'processes',
  'employees',
  'holidays',
  'brands',
  'pods',
];

const RESET_INSERT_ORDER = [
  ['pods', seedData.pods],
  ['employees', seedData.employees],
  ['brands', seedData.brands],
  ['processes', seedData.processes],
  ['assignments', seedData.assignments],
  ['coverage_rules', seedData.coverageRules],
  ['holidays', seedData.holidays],
  ['leaves', seedData.leaves],
  ['comp_offs', seedData.compOffs],
  ['roster_entries', seedData.rosterEntries],
];

const BATCH_SIZE = 500;

function throwSupabaseError(error, operation) {
  if (error) {
    const reason = error.message || error.details || error.hint || 'Unknown Supabase error.';
    throw new Error(`${operation}: ${reason}`);
  }
}

async function getCollection(table) {
  const { data, error } = await supabase.from(table).select('*');
  throwSupabaseError(error, `Unable to load ${table}`);
  return data;
}

async function saveCollectionItem(table, item) {
  if (!item?.id) {
    throw new Error('A string id is required.');
  }

  const { data, error } = await supabase
    .from(table)
    .upsert(item)
    .select()
    .single();
  throwSupabaseError(error, `Unable to save record to ${table}`);
  return data;
}

async function deleteCollectionItem(table, id) {
  const { data, error } = await supabase
    .from(table)
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  throwSupabaseError(error, `Unable to delete record from ${table}`);
  if (!data) {
    throw new Error(`Record "${id}" was not found in ${table}.`);
  }
  return true;
}

function chunks(items, size) {
  const result = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

export async function resetSampleData() {
  for (const table of RESET_DELETE_ORDER) {
    const { error } = await supabase.from(table).delete().not('id', 'is', null);
    throwSupabaseError(error, `Unable to clear ${table} during sample data reset`);
  }

  for (const [table, rows] of RESET_INSERT_ORDER) {
    for (const batch of chunks(rows, BATCH_SIZE)) {
      const { error } = await supabase.from(table).insert(batch);
      throwSupabaseError(error, `Unable to restore ${table} during sample data reset`);
    }
  }

  return seedData;
}

export const getPods = async () => getCollection(TABLES.pods);
export const getEmployees = async () => getCollection(TABLES.employees);
export const getBrands = async () => getCollection(TABLES.brands);
export const getProcesses = async () => getCollection(TABLES.processes);
export const getAssignments = async () => getCollection(TABLES.assignments);
export const getCoverageRules = async () => getCollection(TABLES.coverageRules);
export const getLeaves = async () => getCollection(TABLES.leaves);
export const getCompOffs = async () => getCollection(TABLES.compOffs);
export const getHolidays = async () => getCollection(TABLES.holidays);
export const getRosterEntries = async () => getCollection(TABLES.rosterEntries);

export const savePod = async (item) => saveCollectionItem(TABLES.pods, item);
export const saveEmployee = async (item) => saveCollectionItem(TABLES.employees, item);
export const saveBrand = async (item) => saveCollectionItem(TABLES.brands, item);
export const saveProcess = async (item) => saveCollectionItem(TABLES.processes, item);
export const saveAssignment = async (item) => saveCollectionItem(TABLES.assignments, item);
export const saveCoverageRule = async (item) => saveCollectionItem(TABLES.coverageRules, item);
export const saveLeave = async (item) => saveCollectionItem(TABLES.leaves, item);
export const saveCompOff = async (item) => saveCollectionItem(TABLES.compOffs, item);
export const saveHoliday = async (item) => saveCollectionItem(TABLES.holidays, item);

export async function saveRosterEntries(items) {
  if (!Array.isArray(items)) {
    throw new Error('Saved roster data must be an array.');
  }
  if (items.some((item) => typeof item?.id !== 'string' || !item.id)) {
    throw new Error('Every roster entry must have a string id.');
  }

  for (const batch of chunks(items, BATCH_SIZE)) {
    const { error } = await supabase
      .from(TABLES.rosterEntries)
      .upsert(batch, { onConflict: 'employee,date' });
    throwSupabaseError(error, 'Unable to save roster entries');
  }

  return items;
}

export const deletePod = async (id) => deleteCollectionItem(TABLES.pods, id);
export const deleteEmployee = async (id) => deleteCollectionItem(TABLES.employees, id);
export const deleteBrand = async (id) => deleteCollectionItem(TABLES.brands, id);
export const deleteProcess = async (id) => deleteCollectionItem(TABLES.processes, id);
export const deleteAssignment = async (id) => deleteCollectionItem(TABLES.assignments, id);
export const deleteCoverageRule = async (id) => deleteCollectionItem(TABLES.coverageRules, id);
export const deleteLeave = async (id) => deleteCollectionItem(TABLES.leaves, id);
export const deleteCompOff = async (id) => deleteCollectionItem(TABLES.compOffs, id);
export const deleteHoliday = async (id) => deleteCollectionItem(TABLES.holidays, id);
