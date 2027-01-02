import { currentMonthKey, toInputDate } from '../utils/format';

export const demoOnly = import.meta.env.MODE === 'demo';
export const demoMember = Object.freeze({
  name: 'Demo Member',
  role: 'member',
  teamName: 'Demo Team',
  currency: 'INR',
  isDemo: true,
});

const storageKey = 'expenselens_demo_v1';
export function getDemoMember() {
  const session = JSON.parse(sessionStorage.getItem(storageKey));
  return session ? { ...demoMember, name: session.name || demoMember.name, email: session.email } : null;
}

export const endDemo = () => sessionStorage.removeItem(storageKey);

function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
}

function nextDue(date, frequency) {
  const next = new Date(date);
  if (frequency === 'weekly') {
    next.setUTCDate(next.getUTCDate() + 7);
  } else {
    const months = { monthly: 1, quarterly: 3, yearly: 12 };
    const day = next.getUTCDate();
    next.setUTCMonth(next.getUTCMonth() + months[frequency], 1);
    const end = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0));
    next.setUTCDate(Math.min(day, end.getUTCDate()));
  }
  return toInputDate(next);
}

function expenseRecord(fields, id = crypto.randomUUID()) {
  const team = fields.scope === 'team';
  return {
    ...fields,
    _id: id,
    teamName: team ? fields.teamName || demoMember.teamName : '',
    status: team ? 'pending' : 'approved',
    nextDueDate: fields.isRecurring
      ? fields.nextDueDate || nextDue(fields.date, fields.recurringFrequency)
      : null,
  };
}

export function startDemo(email) {
  const now = new Date();
  const month = currentMonthKey();
  const sample = (title, amount, category, daysAgo, scope = 'personal', dueIn = null) => {
    const day = Math.max(1, now.getDate() - daysAgo);
    const due = new Date(now);
    if (dueIn !== null) due.setDate(now.getDate() + dueIn);
    return expenseRecord({
      title, amount, category, scope,
      date: month + '-' + String(day).padStart(2, '0'),
      paymentMethod: scope === 'team' ? 'Company Card' : 'Card',
      isRecurring: dueIn !== null,
      recurringFrequency: dueIn !== null ? 'monthly' : null,
      nextDueDate: dueIn !== null ? toInputDate(due) : null,
    });
  };

  const expenses = [
    sample('Project travel', 920, 'Travel', 0, 'team'),
    sample('Weekly groceries', 3450, 'Food & Dining', 1),
    sample('Home internet', 1199, 'Utilities', 2, 'personal', 11),
    sample('Cloud hosting', 6400, 'Cloud & Infra', 3, 'team', 5),
    sample('Weekend dinner', 1850, 'Food & Dining', 4),
    sample('Apartment rent', 14500, 'Housing', 5, 'personal', 24),
    { ...sample('Design workspace', 1600, 'SaaS & Tools', 6, 'team', 18), status: 'approved' },
    sample('Online course', 2499, 'Education', 7),
  ];
  const history = [[19200, 5700], [17100, 4500], [20500, 7200], [14700, 6100], [21100, 8100]];
  history.forEach(([personal, team], index) => {
    const period = shiftMonth(month, -index - 1);
    expenses.push(
      { ...sample('Housing and utilities', personal, 'Housing', 0), date: period + '-05' },
      { ...sample('Project hosting', team, 'Cloud & Infra', 0, 'team'), date: period + '-12', status: 'reimbursed' }
    );
  });

  const budgets = [
    { scope: 'personal', category: 'Overall', limitAmount: 28000 },
    { scope: 'team', category: 'Overall', limitAmount: 14000 },
    { scope: 'personal', category: 'Food & Dining', limitAmount: 6000 },
    { scope: 'team', category: 'Cloud & Infra', limitAmount: 7500 },
  ].map((budget) => ({ ...budget, month, _id: crypto.randomUUID() }));
  sessionStorage.setItem(storageKey, JSON.stringify({ expenses, budgets, email }));
  return { ...demoMember, email };
}

function readDemo() {
  const data = JSON.parse(sessionStorage.getItem(storageKey));
  if (!data) throw new Error('The demo has ended. Open a new demo to continue.');
  return data;
}

function sum(items, key = 'amount') {
  return Number(items.reduce((total, item) => total + item[key], 0).toFixed(2));
}

function filterExpenses(expenses, params) {
  const search = params.search?.trim().toLowerCase();
  return expenses.filter((item) => {
    if (params.scope && params.scope !== 'all' && item.scope !== params.scope) return false;
    if (params.category && params.category !== 'all' && item.category !== params.category) return false;
    if (params.isRecurring === 'true' && !item.isRecurring) return false;
    return !search || [item.title, item.notes, item.category].some((text) => text?.toLowerCase().includes(search));
  });
}

function listExpenses(expenses, { page = 1, limit = 12, sortBy = 'date', sortOrder = 'desc' }) {
  const direction = sortOrder === 'asc' ? 1 : -1;
  expenses.sort((a, b) => {
    const comparison = sortBy === 'amount' ? a.amount - b.amount : a[sortBy].localeCompare(b[sortBy]);
    return direction * comparison;
  });
  return {
    data: expenses.slice((page - 1) * limit, page * limit),
    summary: { totalAmount: sum(expenses), count: expenses.length },
    pagination: { total: expenses.length, page, totalPages: Math.max(1, Math.ceil(expenses.length / limit)) },
  };
}

function budgetHealth({ expenses, budgets }, { month, scope }) {
  return budgets.filter((budget) => budget.month === month && (!scope || scope === 'all' || scope === budget.scope))
    .map((budget) => {
      const spent = sum(expenses.filter((item) => item.date.startsWith(month) && item.scope === budget.scope
        && (budget.category === 'Overall' || item.category === budget.category)));
      const percentUsed = Math.round(spent / budget.limitAmount * 100);
      const status = spent > budget.limitAmount ? 'exceeded' : percentUsed >= 80 ? 'warning' : 'ok';
      return { ...budget, spent, percentUsed, status, remaining: budget.limitAmount - spent };
    });
}

function dashboard(state, params) {
  const { month, scope } = params;
  const expenses = filterExpenses(state.expenses, { scope });
  const current = expenses.filter((item) => item.date.startsWith(month));
  const totalSpend = sum(current);
  const monthlyTrend = Array.from({ length: 6 }, (_, index) => {
    const period = shiftMonth(month, index - 5);
    const rows = expenses.filter((item) => item.date.startsWith(period));
    return {
      month: period,
      personal: sum(rows.filter((item) => item.scope === 'personal')),
      team: sum(rows.filter((item) => item.scope === 'team')),
    };
  });
  const previous = monthlyTrend[4].personal + monthlyTrend[4].team;
  const categories = [...new Set(current.map((item) => item.category))];
  const categoryBreakdown = categories.map((category) => ({
    category, total: sum(current.filter((item) => item.category === category)),
  })).sort((a, b) => b.total - a.total);
  const budgets = budgetHealth(state, params);
  const overall = budgets.filter((budget) => budget.category === 'Overall');
  const limit = sum(overall, 'limitAmount');
  const recurring = expenses.filter((item) => item.isRecurring);
  const monthlyRates = { weekly: 52 / 12, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 };
  const recurringTotal = recurring.reduce((total, item) => total + item.amount * monthlyRates[item.recurringFrequency], 0);
  return {
    kpis: {
      totalSpend,
      expenseCount: current.length,
      momChangePercent: previous ? Number(((totalSpend / previous - 1) * 100).toFixed(1)) : null,
      overallBudgetLimit: limit,
      budgetRemaining: sum(overall, 'remaining'),
      budgetPercentUsed: limit ? Math.round(sum(overall, 'spent') / limit * 100) : 0,
      recurringMonthlyEquivalent: Number(recurringTotal.toFixed(2)),
      recurringCount: recurring.length,
      pendingApprovals: state.expenses.filter((item) => item.status === 'pending').length,
    },
    monthlyTrend, categoryBreakdown, budgetHealth: budgets,
    recentExpenses: listExpenses(expenses, { limit: 6 }).data,
    upcomingRecurring: recurring.filter((item) => Date.parse(item.nextDueDate) <= Date.now() + 30 * 86400000)
      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)).slice(0, 5),
  };
}

function exportCsv(expenses) {
  const rows = [['Date', 'Title', 'Scope', 'Team', 'Category', 'Amount', 'Payment Method', 'Status',
    'Recurring', 'Frequency', 'Next Due Date', 'Notes']];
  for (const item of expenses) {
    rows.push([item.date, item.title, item.scope, item.teamName, item.category, item.amount.toFixed(2),
      item.paymentMethod, item.status, item.isRecurring ? 'Yes' : 'No', item.recurringFrequency,
      item.nextDueDate, item.notes]);
  }
  const cell = (value) => {
    const text = String(value ?? '').replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""');
    return '"' + text + '"';
  };
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

// The demo implements only the member views. It never falls back to the signed-in API.
export const demoApi = {
  async get(path, { params = {} } = {}) {
    const state = readDemo();
    if (path === '/analytics/dashboard') return { data: dashboard(state, params) };
    if (path === '/budgets') return { data: { data: budgetHealth(state, params) } };
    const rows = filterExpenses(state.expenses, params);
    if (path === '/expenses') return { data: listExpenses(rows, params) };
    if (path === '/expenses/export/csv') return { data: exportCsv(rows) };
    throw new Error('This view is unavailable in the member demo.');
  },

  async post(path, fields) {
    const state = readDemo();
    if (path === '/expenses') {
      state.expenses.unshift(expenseRecord(fields));
    } else {
      const id = path.match(/^\/expenses\/([^/]+)\/log-payment$/)?.[1];
      const bill = state.expenses.find((item) => item._id === id && item.isRecurring);
      if (!bill) throw new Error('Recurring bill not found.');
      const payment = { ...bill, date: toInputDate(), isRecurring: false, recurringFrequency: null };
      state.expenses.unshift(expenseRecord(payment));
      bill.nextDueDate = nextDue(bill.nextDueDate, bill.recurringFrequency);
    }
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  },

  async patch(path, fields) {
    const state = readDemo();
    if (path === '/auth/profile') {
      const name = fields.name.trim();
      if (name.length < 2 || name.length > 80) {
        throw new Error('Enter a display name between 2 and 80 characters.');
      }
      state.name = name;
      sessionStorage.setItem(storageKey, JSON.stringify(state));
      return { data: { user: getDemoMember() } };
    }
    const index = state.expenses.findIndex((item) => path === '/expenses/' + item._id);
    if (index < 0) throw new Error('Expense not found.');
    state.expenses[index] = expenseRecord(fields, state.expenses[index]._id);
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  },

  async put(path, fields) {
    if (path !== '/budgets') throw new Error('Unknown demo action.');
    const state = readDemo();
    const budget = state.budgets.find((item) => item.scope === fields.scope &&
      item.category === fields.category && item.month === fields.month);
    if (budget) budget.limitAmount = fields.limitAmount;
    else state.budgets.push({ ...fields, _id: crypto.randomUUID() });
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  },

  async delete(path) {
    const state = readDemo();
    const [, collection, id] = path.split('/');
    if (!['expenses', 'budgets'].includes(collection)) throw new Error('Unknown demo action.');
    state[collection] = state[collection].filter((item) => item._id !== id);
    sessionStorage.setItem(storageKey, JSON.stringify(state));
  },
};
