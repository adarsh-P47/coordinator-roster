export function parseDate(date) {
  if (typeof date !== 'string') return null;
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return null;
  const result = new Date(year, month - 1, day);
  return Number.isNaN(result.getTime()) ? null : result;
}

export function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysInMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  if (!year || !monthNumber) return [];
  return Array.from(
    { length: new Date(year, monthNumber, 0).getDate() },
    (_, index) => formatDate(new Date(year, monthNumber - 1, index + 1)),
  );
}

export function getWeekday(date) {
  const parsed = typeof date === 'string' ? parseDate(date) : date;
  return parsed
    ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][parsed.getDay()]
    : '';
}

export function isHoliday(date, holidays = []) {
  return holidays.some((holiday) => holiday.date === date);
}

export function isSunday(date) {
  return getWeekday(date) === 'Sunday';
}

export function getWeekGroups(month) {
  const weeks = [];
  let currentWeek = null;
  getDaysInMonth(month).forEach((date) => {
    const weekday = parseDate(date).getDay();
    if (weekday === 1 || currentWeek === null) {
      currentWeek = [];
      weeks.push(currentWeek);
    }
    currentWeek.push(date);
  });
  return weeks;
}

export function isFullWeekInMonth(week, month) {
  if (!week || week.length !== 7) return false;
  const [year, monthNumber] = month.split('-').map(Number);
  const start = parseDate(week[0]);
  const end = parseDate(week[week.length - 1]);
  return start.getMonth() === monthNumber - 1 &&
    end.getMonth() === monthNumber - 1 &&
    start.getFullYear() === year &&
    end.getFullYear() === year;
}

// Coverage rules are operating-calendar rules. They are independent of employee
// weekly-off rules, approved leaves and comp-offs.
export function isCoverageRequired(rule, date, holidays = []) {
  if (!rule) return false;
  if (rule.calendar_type === '365_days') return true;
  if (rule.calendar_type === 'daily_except_holidays') {
    return !isHoliday(date, holidays);
  }
  if (rule.calendar_type === 'sundays_and_holidays_off') {
    return !isSunday(date) && !isHoliday(date, holidays);
  }
  return false;
}
