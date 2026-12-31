import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ExpenseModal from '../components/ExpenseModal';
import BudgetProgressBar from '../components/BudgetProgressBar';
import { CATEGORY_COLORS, STATUS_STYLES } from '../utils/constants';
import {
  currentMonthKey,
  formatCurrency,
  formatDate,
  formatMonthLabel,
} from '../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [month, setMonth] = useState(currentMonthKey());
  const [scope, setScope] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadDashboard = useCallback(
    async (signal) => {
      setLoading(true);
      try {
        const res = await api.get('/analytics/dashboard', {
          params: { month, scope },
          signal,
        });
        setData(res.data);
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          toast.error(err.message);
        }
      } finally {
        setLoading(false);
      }
    },
    [month, scope, toast]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const handleCreateExpense = async (payload) => {
    await api.post('/expenses', payload);
    toast.success('Expense added.');
    loadDashboard();
  };

  const kpis = data?.kpis || {};
  const trendData = useMemo(
    () =>
      (data?.monthlyTrend || []).map((item) => ({
        ...item,
        label: formatMonthLabel(item.month).split(' ')[0],
      })),
    [data?.monthlyTrend]
  );

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Dashboard</h1>
          <p className="text-sm text-stone-500">
            {formatMonthLabel(month)} · {scope === 'all' ? 'Personal & Team' : scope}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-stone-200/70 p-1">
            {['all', 'personal', 'team'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`rounded-md px-3 py-1 text-xs font-semibold capitalize ${
                  scope === s ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700"
          />

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </button>
        </div>
      </div>

      {/* 3 Clean Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <p className="text-xs font-medium text-stone-500">Total Spent</p>
          <p className="mt-1.5 text-2xl font-bold text-stone-900 tabular-nums">
            {loading ? '—' : formatCurrency(kpis.totalSpend, currency)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {kpis.expenseCount || 0} transactions
            {kpis.momChangePercent !== null && kpis.momChangePercent !== undefined
              ? ` · ${kpis.momChangePercent > 0 ? '+' : ''}${kpis.momChangePercent}% vs last month`
              : ''}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <p className="text-xs font-medium text-stone-500">Monthly Budget Left</p>
          <p className="mt-1.5 text-2xl font-bold text-stone-900 tabular-nums">
            {loading
              ? '—'
              : kpis.overallBudgetLimit > 0
              ? formatCurrency(kpis.budgetRemaining, currency)
              : 'Not set'}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {kpis.overallBudgetLimit > 0
              ? `${kpis.budgetPercentUsed}% of ${formatCurrency(kpis.overallBudgetLimit, currency)}`
              : 'Set a cap in Budgets'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <p className="text-xs font-medium text-stone-500">Monthly Recurring</p>
          <p className="mt-1.5 text-2xl font-bold text-stone-900 tabular-nums">
            {loading ? '—' : formatCurrency(kpis.recurringMonthlyEquivalent, currency)}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {kpis.recurringCount || 0} active bills · {kpis.pendingApprovals || 0} pending approvals
          </p>
        </div>
      </div>

      {/* 2 Charts Side-by-Side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-stone-900">6-Month Spending</h2>
            <div className="flex items-center gap-3 text-xs text-stone-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-700" />
                Personal
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-700" />
                Team
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#78716C' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                <Bar dataKey="personal" name="Personal" stackId="a" fill="#15803D" radius={[0, 0, 4, 4]} />
                <Bar dataKey="team" name="Team" stackId="a" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5 flex flex-col">
          <h2 className="text-sm font-semibold text-stone-900 mb-3">By Category</h2>
          {data?.categoryBreakdown?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4 flex-1">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryBreakdown}
                      dataKey="total"
                      nameKey="category"
                      innerRadius={42}
                      outerRadius={68}
                      paddingAngle={2}
                    >
                      {data.categoryBreakdown.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={CATEGORY_COLORS[entry.category] || '#A8A29E'}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {data.categoryBreakdown.slice(0, 5).map((item) => (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-stone-700 truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[item.category] || '#A8A29E' }}
                      />
                      <span className="truncate">{item.category}</span>
                    </span>
                    <span className="font-medium text-stone-900 tabular-nums ml-2 shrink-0">
                      {formatCurrency(item.total, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-stone-400 py-10">
              No expenses recorded this month.
            </div>
          )}
        </div>
      </div>

      {/* Budgets & Recent Expenses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-stone-900">Budgets</h2>
            <Link to="/budgets" className="text-xs font-semibold text-emerald-700 hover:underline">
              Manage →
            </Link>
          </div>
          {data?.budgetHealth?.length > 0 ? (
            <div className="space-y-4">
              {data.budgetHealth.map((b) => (
                <BudgetProgressBar key={b._id} budget={b} currency={currency} />
              ))}
            </div>
          ) : (
            <p className="text-xs text-stone-400 py-6 text-center">
              No budgets set for {formatMonthLabel(month)}.
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-stone-900">Recent Expenses</h2>
            <Link to="/expenses" className="text-xs font-semibold text-emerald-700 hover:underline">
              View all →
            </Link>
          </div>

          {data?.recentExpenses?.length > 0 ? (
            <div className="divide-y divide-stone-100">
              {data.recentExpenses.map((exp) => (
                <div key={exp._id} className="flex items-center justify-between py-2.5 gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-stone-900">{exp.title}</p>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize ${
                          STATUS_STYLES[exp.status] || STATUS_STYLES.approved
                        }`}
                      >
                        {exp.status}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500">
                      {exp.category} · {exp.scope} · {formatDate(exp.date)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-stone-900 tabular-nums shrink-0">
                    {formatCurrency(exp.amount, currency)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-400 py-8 text-center">
              No expenses yet. Click &ldquo;Add Expense&rdquo; to begin.
            </p>
          )}
        </div>
      </div>

      <ExpenseModal
        open={modalOpen}
        defaultTeamName={user?.teamName}
        onClose={() => setModalOpen(false)}
        onSave={handleCreateExpense}
      />
    </div>
  );
}
