import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, CheckCircle2,
  ClipboardCheck, Plus, ReceiptText, Repeat, Target, Wallet,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ExpenseModal from '../components/ExpenseModal';
import BudgetProgressBar from '../components/BudgetProgressBar';
import StatCard from '../components/StatCard';
import { CATEGORY_COLORS, STATUS_STYLES } from '../utils/constants';
import { currentMonthKey, formatCurrency, formatDate, formatMonthLabel } from '../utils/format';

const chartTooltip = {
  contentStyle: {
    border: '1px solid #e6e1ef', borderRadius: 12,
    boxShadow: '0 8px 24px #25125015', fontSize: 12,
  },
};
const tickStyle = { fontSize: 11, fill: '#6d6580' };
const compactNumber = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });

function DashboardPanel({ title, subtitle, className = '', action, children }) {
  return (
    <section className={'dashboard-panel surface ' + className}>
      <div className="dashboard-panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function PanelLink({ to, children }) {
  return <Link to={to} className="panel-link">{children}<ArrowRight size={14} /></Link>;
}

function CategoryChart({ categories, currency, loading }) {
  if (!categories.length) {
    return (
      <p className="dashboard-empty">
        <ReceiptText size={21} />
        {loading ? 'Loading categories…' : 'No expenses for this period.'}
      </p>
    );
  }

  const total = categories.reduce((sum, category) => sum + category.total, 0);
  return (
    <div className="category-chart">
      <div className="donut">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie data={categories} dataKey="total" nameKey="category" innerRadius="76%" outerRadius="98%"
              paddingAngle={categories.length > 1 ? 4 : 0} startAngle={90} endAngle={-270}
              stroke="none" isAnimationActive={false}>
              {categories.map(({ category }) => (
                <Cell key={category} fill={CATEGORY_COLORS[category] || '#a397ba'} />
              ))}
            </Pie>
            <Tooltip {...chartTooltip} formatter={(value) => formatCurrency(value, currency)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-label">
          <strong>{categories.length}</strong>
          <span>{categories.length === 1 ? 'category' : 'categories'}</span>
        </div>
      </div>
      <ul className="category-legend" aria-label="Spending by category">
        {categories.map(({ category, total: amount }) => (
          <li key={category}>
            <span className="chart-dot" style={{ backgroundColor: CATEGORY_COLORS[category] || '#a397ba' }} />
            <span className="min-w-0 flex-1 break-words">{category}</span>
            <strong className="tabular-nums" title={formatCurrency(amount, currency)}>
              {total > 0 ? Math.round(amount / total * 100) : 0}%
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardPage() {
  const { user, api } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';
  const [month, setMonth] = useState(currentMonthKey());
  const [scope, setScope] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadDashboard = useCallback(async (signal) => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/dashboard', { params: { month, scope }, signal });
      if (!signal?.aborted) setData(res.data);
    } catch (err) {
      if (!signal?.aborted && err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
        setData(null);
        toast.error(err.message);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [api, month, scope, toast]);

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

  const kpis = data?.kpis ?? {};
  const monthLabel = formatMonthLabel(month);
  const monthlyChange = kpis.momChangePercent;
  const ChangeIcon = monthlyChange < 0 ? ArrowDownRight : ArrowUpRight;
  const trendData = (data?.monthlyTrend ?? []).map((item) => ({
    ...item,
    label: formatMonthLabel(item.month).split(' ')[0],
  }));
  const budgetAlerts = (data?.budgetHealth ?? []).filter((budget) => budget.status !== 'ok');

  return (
    <div className="dashboard">
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Track your spending, budgets, and upcoming bills.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input type="month" className="month-control" aria-label="Reporting month" value={month}
            onChange={(event) => { if (event.target.value) setMonth(event.target.value); }} />
          <button type="button" className="button-primary" onClick={() => setModalOpen(true)}>
            <Plus size={17} /> Add expense
          </button>
        </div>
      </div>

      <div className="spending-summary" aria-busy={loading}>
        <div className="summary-art" aria-hidden="true">
          <div className="summary-orbits" />
        </div>
        <div className="relative min-w-0">
          <div className="summary-label">
            <span className="summary-icon"><Wallet size={17} /></span>
            <span>Total spent <span className="summary-date">· {monthLabel}</span></span>
          </div>
          <p className="summary-value tabular-nums">{loading || !data ? '—' : formatCurrency(kpis.totalSpend, currency)}</p>
          <div className="summary-details">
            {loading ? 'Loading spending…' : data ? (
              <>
                <span>{kpis.expenseCount ?? 0} {kpis.expenseCount === 1 ? 'transaction' : 'transactions'}</span>
                {monthlyChange != null && (
                  <>
                    <span className="summary-change"><ChangeIcon size={14} />{Math.abs(monthlyChange)}%</span>
                    <span>vs. last month</span>
                  </>
                )}
              </>
            ) : 'Spending data unavailable'}
          </div>
        </div>
        <div className="scope-switch" role="group" aria-label="Expense scope">
          {[['all', 'All expenses'], ['personal', 'Personal'], ['team', 'Team']].map(([value, label]) => (
            <button type="button" key={value} aria-pressed={scope === value} onClick={() => setScope(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="dashboard-stats">
        <StatCard title="Budget remaining" icon={Target} accent="violet"
          value={loading || !data ? '—' : kpis.overallBudgetLimit > 0 ? formatCurrency(kpis.budgetRemaining, currency) : 'Not set'}
          subtitle={data && (kpis.overallBudgetLimit > 0
            ? kpis.budgetPercentUsed + '% of ' + formatCurrency(kpis.overallBudgetLimit, currency) + ' used'
            : 'Set a monthly limit in Budgets')} />
        <StatCard title="Monthly recurring" icon={Repeat} accent="teal"
          value={loading || !data ? '—' : formatCurrency(kpis.recurringMonthlyEquivalent, currency)}
          subtitle={data && (kpis.recurringCount ?? 0) + (kpis.recurringCount === 1 ? ' active bill' : ' active bills')} />
        <StatCard title="Pending approvals" icon={ClipboardCheck} accent="amber"
          value={loading || !data ? '—' : kpis.pendingApprovals ?? 0}
          subtitle="Team expenses awaiting review" />
      </div>

      <div className="dashboard-charts">
        <DashboardPanel title="Spending trend" subtitle="Personal and team expenses over six months"
          action={
            <div className="trend-legend" aria-label="Chart legend">
              <span><i className="chart-dot bg-brand-600" />Personal</span>
              <span><i className="chart-dot bg-[#bcaaf7]" />Team</span>
            </div>
          }>
          <div className="trend-chart" aria-label="Spending over six months">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={trendData} barGap={4} barSize={17} margin={{ top: 8, right: 5, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="#ece8f2" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="label" tick={tickStyle} axisLine={false} tickLine={false} tickMargin={10} />
                  <YAxis width={41} tick={tickStyle} axisLine={false} tickLine={false} tickMargin={7}
                    tickFormatter={(value) => compactNumber.format(value)} />
                  <Tooltip {...chartTooltip} cursor={{ fill: '#f4efff' }}
                    formatter={(value) => formatCurrency(value, currency)} />
                  <Bar dataKey="personal" name="Personal" fill="#6946db" radius={[5, 5, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="team" name="Team" fill="#bcaaf7" radius={[5, 5, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="dashboard-empty h-full">{loading ? 'Loading spending…' : 'Spending trend unavailable.'}</p>
            )}
          </div>
        </DashboardPanel>

        <DashboardPanel title="Spending by category" subtitle={monthLabel}>
          <CategoryChart categories={data?.categoryBreakdown ?? []} currency={currency} loading={loading} />
        </DashboardPanel>
      </div>

      <div className="dashboard-lists">
        <DashboardPanel title="Recent expenses" action={<PanelLink to="/expenses">View ledger</PanelLink>}>
          {data?.recentExpenses?.length > 0 ? (
            <ul className="divide-y divide-stone-100">
              {data.recentExpenses.map((expense) => (
                <li key={expense._id} className="dashboard-row">
                  <span className="expense-row-icon"><ReceiptText size={17} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{expense.title}</p>
                    <p className="mt-0.5 text-xs text-stone-600">{expense.category} · {expense.scope} · {formatDate(expense.date)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold tabular-nums">{formatCurrency(expense.amount, currency)}</p>
                    <span className={'mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ' + (STATUS_STYLES[expense.status] || STATUS_STYLES.approved)}>
                      {expense.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="dashboard-empty">{loading ? 'Loading expenses…' : 'No recent expenses.'}</p>}
        </DashboardPanel>

        <DashboardPanel title="Budget health" action={<PanelLink to="/budgets">Manage budgets</PanelLink>}>
          {data?.budgetHealth?.length > 0 ? (
            <div className="space-y-5">
              {data.budgetHealth.map((budget) => <BudgetProgressBar key={budget._id} budget={budget} currency={currency} />)}
            </div>
          ) : <p className="dashboard-empty">{loading ? 'Loading budgets…' : 'No budgets set for ' + monthLabel + '.'}</p>}
        </DashboardPanel>

        <DashboardPanel title="Upcoming renewals" action={<PanelLink to="/recurring">View recurring</PanelLink>}>
          {data?.upcomingRecurring?.length > 0 ? (
            <ul className="divide-y divide-stone-100">
              {data.upcomingRecurring.map((item) => {
                const days = Math.ceil((new Date(item.nextDueDate) - new Date(new Date().toDateString())) / 86400000);
                const label = days < 0 ? 'Overdue by ' + Math.abs(days) + 'd' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : 'In ' + days + ' days';
                const tone = days < 0 ? 'bg-rose-50 text-rose-700' : days <= 3 ? 'bg-amber-50 text-amber-800' : 'bg-stone-100 text-stone-700';
                return (
                  <li key={item._id} className="dashboard-row">
                    <span className="expense-row-icon"><Repeat size={17} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{item.title}</p>
                      <p className="mt-0.5 text-xs text-stone-600">{item.category} · {formatDate(item.nextDueDate)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold tabular-nums">{formatCurrency(item.amount, currency)}</p>
                      <span className={'mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ' + tone}>{label}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="dashboard-empty">{loading ? 'Loading renewals…' : 'No bills due in the next 30 days.'}</p>}
        </DashboardPanel>

        <DashboardPanel title="Budget alerts">
          {budgetAlerts.length > 0 ? (
            <ul className="space-y-2">
              {budgetAlerts.map((budget) => (
                <li key={budget._id} className={'flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-xs ' + (budget.status === 'exceeded' ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-900')}>
                  <AlertTriangle size={16} className="shrink-0" />
                  <div>
                    <p className="font-bold">{budget.category} · {budget.scope} · {budget.percentUsed}% used</p>
                    <p className="mt-0.5">{formatCurrency(budget.spent, currency)} of {formatCurrency(budget.limitAmount, currency)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dashboard-empty">
              {data && <CheckCircle2 size={20} />}
              {loading ? 'Checking budgets…' : data ? 'No budget alerts for this period.' : 'Budget alerts unavailable.'}
            </p>
          )}
        </DashboardPanel>
      </div>

      <ExpenseModal open={modalOpen} defaultTeamName={user?.teamName}
        onClose={() => setModalOpen(false)} onSave={handleCreateExpense} />
    </div>
  );
}
