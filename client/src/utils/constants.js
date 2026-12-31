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
  'Cloud & Infra': '#0EA5E9',
  'SaaS & Tools': '#6366F1',
  'Food & Dining': '#F59E0B',
  Travel: '#10B981',
  Utilities: '#14B8A6',
  Housing: '#8B5CF6',
  Health: '#EC4899',
  Office: '#64748B',
  Entertainment: '#F97316',
  Education: '#3B82F6',
  Other: '#94A3B8',
};

export const STATUS_STYLES = {
  approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  reimbursed: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20',
};
