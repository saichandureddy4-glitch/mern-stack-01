export const EXPENSE_CATEGORIES = [
  'Cloud & Infra',
  'SaaS & Tools',
  'Food & Dining',
  'Travel',
  'Utilities',
  'Housing',
  'Health',
  'Office',
  'Entertainment',
  'Education',
  'Other',
];

export const BUDGET_CATEGORIES = ['Overall', ...EXPENSE_CATEGORIES];

export const PAYMENT_METHODS = ['Card', 'UPI', 'Bank Transfer', 'Cash', 'Company Card'];

export const RECURRING_FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
];

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
];

export const CATEGORY_COLORS = {
  'Cloud & Infra': '#4a96d0',
  'SaaS & Tools': '#9679ed',
  'Food & Dining': '#e8a84f',
  Travel: '#2fa688',
  Utilities: '#35a9bc',
  Housing: '#6946db',
  Health: '#df7aa5',
  Office: '#736d95',
  Entertainment: '#de7f64',
  Education: '#687ee1',
  Other: '#a397ba',
};

export const STATUS_STYLES = {
  approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  reimbursed: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20',
};
