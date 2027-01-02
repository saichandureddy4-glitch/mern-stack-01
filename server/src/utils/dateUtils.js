const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Returns YYYY-MM for the provided Date (defaults to now) in UTC.
 */
function toMonthKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Returns inclusive start Date and exclusive end Date for a YYYY-MM month key.
 */
function getMonthBounds(monthKey) {
  if (!MONTH_REGEX.test(monthKey)) {
    throw new Error(`Invalid month key: ${monthKey}`);
  }
  const [year, month] = monthKey.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  return { start, end };
}

/**
 * Advances a date forward by one recurring interval.
 */
function computeNextDueDate(fromDate, frequency) {
  const next = new Date(fromDate);
  if (Number.isNaN(next.getTime())) {
    throw new Error('Invalid base date for recurring schedule');
  }

  const addMonths = (count) => {
    const originalDay = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + count);
    const lastDay = new Date(
      Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)
    ).getUTCDate();
    next.setUTCDate(Math.min(originalDay, lastDay));
  };

  switch (frequency) {
    case 'weekly':
      next.setUTCDate(next.getUTCDate() + 7);
      break;
    case 'monthly':
      addMonths(1);
      break;
    case 'quarterly':
      addMonths(3);
      break;
    case 'yearly':
      addMonths(12);
      break;
    default:
      return null;
  }
  return next;
}

/**
 * Converts a recurring expense amount into its monthly equivalent cost.
 */
function toMonthlyEquivalent(amount, frequency) {
  switch (frequency) {
    case 'weekly':
      return amount * (52 / 12);
    case 'monthly':
      return amount;
    case 'quarterly':
      return amount / 3;
    case 'yearly':
      return amount / 12;
    default:
      return 0;
  }
}

/**
 * Returns the last N month keys up to and including anchorMonth.
 */
function getRecentMonthKeys(count = 6, anchorMonth = toMonthKey()) {
  const [year, month] = anchorMonth.split('-').map(Number);
  const keys = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    keys.push(toMonthKey(d));
  }
  return keys;
}

module.exports = {
  MONTH_REGEX,
  toMonthKey,
  getMonthBounds,
  computeNextDueDate,
  toMonthlyEquivalent,
  getRecentMonthKeys,
};
