// Returns today's local date as "YYYY-MM-DD" for HTML date inputs and checks.
export function todayISO() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// Splits a comma-separated input string into a trimmed array without blanks.
export function splitCommaList(value = '') {
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}
