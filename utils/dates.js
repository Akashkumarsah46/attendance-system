// Attendance dates are stored as UTC midnight of the calendar day (YYYY-MM-DD).
function todayString() {
  return new Date().toLocaleDateString('en-CA'); // local calendar day, YYYY-MM-DD
}

function parseDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return null;
  const d = new Date(str + 'T00:00:00.000Z');
  return isNaN(d.getTime()) ? null : d;
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toISOString().slice(0, 10);
}

function prettyDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

module.exports = { todayString, parseDate, formatDate, prettyDate };
