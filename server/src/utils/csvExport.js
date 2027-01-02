/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and properly quotes CSV cells.
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function expensesToCsv(expenses) {
  const headers = [
    'Date',
    'Title',
    'Scope',
    'Team',
    'Category',
    'Amount',
    'Payment Method',
    'Status',
    'Recurring',
    'Frequency',
    'Next Due Date',
    'Notes',
  ];

  const rows = expenses.map((exp) => [
    exp.date ? new Date(exp.date).toISOString().slice(0, 10) : '',
    exp.title,
    exp.scope,
    exp.teamName || '',
    exp.category,
    Number(exp.amount).toFixed(2),
    exp.paymentMethod,
    exp.status,
    exp.isRecurring ? 'Yes' : 'No',
    exp.recurringFrequency || '',
    exp.nextDueDate ? new Date(exp.nextDueDate).toISOString().slice(0, 10) : '',
    exp.notes || '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

module.exports = { escapeCsvCell, expensesToCsv };
