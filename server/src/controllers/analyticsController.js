const { Expense } = require('../models/Expense');
const { Budget } = require('../models/Budget');
const asyncHandler = require('../utils/asyncHandler');
const {
  MONTH_REGEX,
  toMonthKey,
  getMonthBounds,
  getRecentMonthKeys,
  toMonthlyEquivalent,
} = require('../utils/dateUtils');
const { computeBudgetStatus } = require('./budgetController');

const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const month = req.query.month && MONTH_REGEX.test(req.query.month) ? req.query.month : toMonthKey();
  const scopeFilter =
    req.query.scope && ['personal', 'team'].includes(req.query.scope) ? req.query.scope : 'all';

  const { start, end } = getMonthBounds(month);
  const trendMonths = getRecentMonthKeys(6, month);
  const prevMonthKey = trendMonths[trendMonths.length - 2];
  const { start: prevStart, end: prevEnd } = getMonthBounds(prevMonthKey);
  const { start: trendStart } = getMonthBounds(trendMonths[0]);

  const baseMatch = { user: req.user._id };
  if (scopeFilter !== 'all') baseMatch.scope = scopeFilter;

  const budgetMatch = { user: req.user._id, month };
  if (scopeFilter !== 'all') budgetMatch.scope = scopeFilter;

  const pendingMatch =
    req.user.role === 'admin'
      ? { scope: 'team', status: 'pending' }
      : { user: req.user._id, scope: 'team', status: 'pending' };

  // Single current-month aggregation grouped by { scope, category } derives totals,
  // scope split, category breakdown, and budget spent without extra round-trips.
  const [
    monthScopeCategoryAgg,
    prevAgg,
    trendAgg,
    budgets,
    recurringItems,
    recentExpenses,
    pendingCount,
  ] = await Promise.all([
    Expense.aggregate([
      { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: { scope: '$scope', category: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { ...baseMatch, date: { $gte: prevStart, $lt: prevEnd } } },
      { $group: { _id: null, totalSpend: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { ...baseMatch, date: { $gte: trendStart, $lt: end } } },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: '%Y-%m', date: '$date' } },
            scope: '$scope',
          },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Budget.find(budgetMatch).lean(),
    Expense.find({ ...baseMatch, isRecurring: true }).sort({ nextDueDate: 1 }).lean(),
    Expense.find(baseMatch).sort({ date: -1, createdAt: -1 }).limit(6).lean(),
    Expense.countDocuments(pendingMatch),
  ]);

  const scopeSplit = { personal: 0, team: 0 };
  const spentByScopeCategory = new Map();
  const categoryTotals = new Map();
  let totalSpend = 0;
  let expenseCount = 0;

  for (const row of monthScopeCategoryAgg) {
    const { scope, category } = row._id;
    if (scope === 'personal' || scope === 'team') {
      scopeSplit[scope] += row.total;
    }
    spentByScopeCategory.set(`${scope}::${category}`, row.total);

    if (scopeFilter === 'all' || scope === scopeFilter) {
      totalSpend += row.total;
      expenseCount += row.count;
      const existing = categoryTotals.get(category) || { total: 0, count: 0 };
      existing.total += row.total;
      existing.count += row.count;
      categoryTotals.set(category, existing);
    }
  }

  totalSpend = Number(totalSpend.toFixed(2));
  scopeSplit.personal = Number(scopeSplit.personal.toFixed(2));
  scopeSplit.team = Number(scopeSplit.team.toFixed(2));

  const prevTotalSpend = Number((prevAgg[0]?.totalSpend || 0).toFixed(2));
  const momChangePercent =
    prevTotalSpend > 0
      ? Number((((totalSpend - prevTotalSpend) / prevTotalSpend) * 100).toFixed(1))
      : null;

  const categoryBreakdown = Array.from(categoryTotals.entries())
    .map(([category, info]) => ({
      category,
      total: Number(info.total.toFixed(2)),
      count: info.count,
      share: totalSpend > 0 ? Number(((info.total / totalSpend) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const trendMap = new Map(
    trendMonths.map((key) => [key, { month: key, personal: 0, team: 0, total: 0 }])
  );
  for (const row of trendAgg) {
    const entry = trendMap.get(row._id.month);
    if (entry) {
      entry[row._id.scope] = Number(row.total.toFixed(2));
      entry.total = Number((entry.personal + entry.team).toFixed(2));
    }
  }

  const budgetHealth = budgets
    .map((b) => {
      const spent =
        b.category === 'Overall'
          ? scopeSplit[b.scope] || 0
          : spentByScopeCategory.get(`${b.scope}::${b.category}`) || 0;
      return {
        ...b,
        ...computeBudgetStatus(spent, b.limitAmount),
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);

  const overallBudgets = budgetHealth.filter((b) => b.category === 'Overall');
  const overallLimit = overallBudgets.reduce((sum, b) => sum + b.limitAmount, 0);
  const budgetedSpend = overallBudgets.reduce((sum, b) => sum + (scopeSplit[b.scope] || 0), 0);

  const recurringMonthlyEquivalent = Number(
    recurringItems
      .reduce((sum, item) => sum + toMonthlyEquivalent(item.amount, item.recurringFrequency), 0)
      .toFixed(2)
  );

  const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const upcomingRecurring = recurringItems
    .filter((item) => item.nextDueDate && new Date(item.nextDueDate) <= in30Days)
    .slice(0, 5);

  res.json({
    success: true,
    month,
    scope: scopeFilter,
    kpis: {
      totalSpend,
      expenseCount,
      avgExpense: expenseCount > 0 ? Number((totalSpend / expenseCount).toFixed(2)) : 0,
      prevTotalSpend,
      momChangePercent,
      overallBudgetLimit: overallLimit,
      budgetRemaining: overallLimit > 0 ? Number((overallLimit - budgetedSpend).toFixed(2)) : null,
      budgetPercentUsed: overallLimit > 0 ? Math.round((budgetedSpend / overallLimit) * 100) : null,
      recurringMonthlyEquivalent,
      recurringCount: recurringItems.length,
      pendingApprovals: pendingCount,
    },
    scopeSplit,
    categoryBreakdown,
    monthlyTrend: Array.from(trendMap.values()),
    budgetHealth: budgetHealth.slice(0, 6),
    upcomingRecurring,
    recentExpenses,
  });
});

module.exports = { getDashboardAnalytics };
