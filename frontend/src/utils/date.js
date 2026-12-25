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

// Calculates inclusive day count between two YYYY-MM-DD strings (capped at maxDays).
export function countTripDays(startDate, endDate, maxDays = 30) {
  if (!startDate || !endDate) return null;
  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return null;
  return Math.min(maxDays, Math.floor((e - s) / 86400000) + 1);
}

export function formatShortDate(value) {
  return value ? new Date(value).toLocaleDateString() : '';
}

export function formatDateRange(startDate, endDate) {
  if (!startDate) return '';
  return endDate ? `${formatShortDate(startDate)} – ${formatShortDate(endDate)}` : formatShortDate(startDate);
}

export function formatTime(value) {
  return value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
}

export function formatMemberSince(value) {
  return value ? new Date(value).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : null;
}

export function toDateInput(value) {
  return value ? String(value).slice(0, 10) : '';
}
