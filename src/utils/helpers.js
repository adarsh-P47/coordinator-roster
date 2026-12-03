export function getById(collection = [], id) {
  return collection.find((item) => item.id === id);
}

export function createId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function groupBy(collection = [], key) {
  return collection.reduce((groups, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key];
    if (!groups[groupKey]) groups[groupKey] = [];
    groups[groupKey].push(item);
    return groups;
  }, {});
}

export function getMonthFromDate(date) {
  return typeof date === 'string' ? date.slice(0, 7) : '';
}

export function formatEmployeeName(employee) {
  return employee?.name || 'Unknown employee';
}
