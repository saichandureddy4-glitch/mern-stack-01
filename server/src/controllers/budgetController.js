const { Budget } = require('../models/Budget');
const { Expense } = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { MONTH_REGEX, toMonthKey, getMonthBounds } = require('../utils/dateUtils');

function computeBudgetStatus(spent, limitAmount) {
  const percentUsed = limitAmount > 0 ? Math.round((spent / limitAmount) * 100) : 0;
  let status = 'ok';
  if (spent > limitAmount) status = 'exceeded';
  else if (percentUsed >= 80) status = 'warning';

  return {
    spent: Number(spent.toFixed(2)),
    remaining: Number((limitAmount - spent).toFixed(2)),
    percentUsed,
    status,
  };
}

const listBudgets = asyncHandler(async (req, res) => {
  const month = req.query.month && MONTH_REGEX.test(req.query.month) ? req.query.month : toMonthKey();
  const { start, end } = getMonthBounds(month);

  const budgetFilter = { user: req.user._id, month };
  const expenseMatch = { user: req.user._id, date: { $gte: start, $lt: end } };

  if (req.query.scope && ['personal', 'team'].includes(req.query.scope)) {
    budgetFilter.scope = req.query.scope;
    expenseMatch.scope = req.query.scope;
  }

  const [budgets, spentAgg] = await Promise.all([
    Budget.find(budgetFilter).sort({ category: 1 }).lean(),
    Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: { scope: '$scope', category: '$category' },
          total: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const spentByScopeCategory = new Map();
  const spentByScopeTotal = new Map();

  for (const row of spentAgg) {
    const scopeKey = row._id.scope;
    spentByScopeCategory.set(`${scopeKey}::${row._id.category}`, row.total);
    spentByScopeTotal.set(scopeKey, (spentByScopeTotal.get(scopeKey) || 0) + row.total);
  }

  const enriched = budgets.map((b) => {
    const spent =
      b.category === 'Overall'
        ? spentByScopeTotal.get(b.scope) || 0
        : spentByScopeCategory.get(`${b.scope}::${b.category}`) || 0;

    return {
      ...b,
      ...computeBudgetStatus(spent, b.limitAmount),
    };
  });

  // Sort Overall budgets to the top for clarity
  enriched.sort((a, b) => {
    if (a.category === 'Overall' && b.category !== 'Overall') return -1;
    if (a.category !== 'Overall' && b.category === 'Overall') return 1;
    return b.percentUsed - a.percentUsed;
  });

  res.json({
    success: true,
    month,
    data: enriched,
  });
});

const upsertBudget = asyncHandler(async (req, res) => {
  const { scope = 'personal', category, month, limitAmount } = req.body;
  const targetMonth = month || toMonthKey();

  const budget = await Budget.findOneAndUpdate(
    { user: req.user._id, scope, category, month: targetMonth },
    { $set: { limitAmount: Number(limitAmount) } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    success: true,
    message: 'Budget saved successfully.',
    data: budget,
  });
});

const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findById(req.params.id);
  if (!budget) {
    throw new ApiError(404, 'Budget not found.');
  }

  if (budget.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only delete your own budgets.');
  }

  await budget.deleteOne();

  res.json({
    success: true,
    message: 'Budget deleted successfully.',
  });
});

module.exports = {
  listBudgets,
  upsertBudget,
  deleteBudget,
  computeBudgetStatus,
};
