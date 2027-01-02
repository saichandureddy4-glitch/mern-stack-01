const { Expense } = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { MONTH_REGEX, getMonthBounds, computeNextDueDate } = require('../utils/dateUtils');
const { expensesToCsv } = require('../utils/csvExport');

const SORTABLE_FIELDS = new Set(['date', 'amount', 'title', 'category', 'createdAt', 'nextDueDate']);

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildExpenseFilter(user, query) {
  const filter = { user: user._id };

  if (query.scope && ['personal', 'team'].includes(query.scope)) {
    filter.scope = query.scope;
  }

  if (query.category && query.category !== 'all') {
    filter.category = query.category;
  }

  if (query.status && ['approved', 'pending', 'reimbursed'].includes(query.status)) {
    filter.status = query.status;
  }

  if (query.isRecurring === 'true') {
    filter.isRecurring = true;
  } else if (query.isRecurring === 'false') {
    filter.isRecurring = false;
  }

  if (query.search && query.search.trim()) {
    const safeSearch = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: safeSearch }, { notes: safeSearch }, { category: safeSearch }];
  }

  if (query.month && MONTH_REGEX.test(query.month)) {
    const { start, end } = getMonthBounds(query.month);
    filter.date = { $gte: start, $lt: end };
  } else if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  return filter;
}

const listExpenses = asyncHandler(async (req, res) => {
  const filter = buildExpenseFilter(req.user, req.query);

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;

  const sortField = SORTABLE_FIELDS.has(req.query.sortBy) ? req.query.sortBy : 'date';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  const sort = { [sortField]: sortOrder, _id: -1 };

  const [items, total, summaryAgg] = await Promise.all([
    Expense.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Expense.countDocuments(filter),
    Expense.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summary = summaryAgg[0] || { totalAmount: 0, count: 0 };

  res.json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    summary: {
      totalAmount: Number(summary.totalAmount.toFixed(2)),
      count: summary.count,
    },
  });
});

const exportExpensesCsv = asyncHandler(async (req, res) => {
  const filter = buildExpenseFilter(req.user, req.query);
  const items = await Expense.find(filter).sort({ date: -1 }).limit(2000).lean();

  const csv = expensesToCsv(items);
  const stamp = new Date().toISOString().slice(0, 10);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="expenselens-${stamp}.csv"`);
  res.send(csv);
});

const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }

  const isOwner = expense.user.toString() === req.user._id.toString();
  const isAdminReadingTeam = req.user.role === 'admin' && expense.scope === 'team';
  if (!isOwner && !isAdminReadingTeam) {
    throw new ApiError(403, 'You do not have access to this expense.');
  }

  res.json({ success: true, data: expense });
});

const createExpense = asyncHandler(async (req, res) => {
  const {
    scope = 'personal',
    teamName,
    title,
    amount,
    category,
    date,
    paymentMethod,
    notes,
    isRecurring = false,
    recurringFrequency = null,
    nextDueDate = null,
  } = req.body;

  const expenseDate = date ? new Date(date) : new Date();
  let resolvedFrequency = null;
  let resolvedNextDue = null;

  if (isRecurring) {
    if (!recurringFrequency) {
      throw new ApiError(400, 'Please select a frequency for recurring expenses.');
    }
    resolvedFrequency = recurringFrequency;
    resolvedNextDue = nextDueDate
      ? new Date(nextDueDate)
      : computeNextDueDate(expenseDate, recurringFrequency);
  }

  // Team expenses submitted by standard members enter approval workflow
  const resolvedStatus = scope === 'team' && req.user.role !== 'admin' ? 'pending' : 'approved';

  const expense = await Expense.create({
    user: req.user._id,
    scope,
    teamName: scope === 'team' ? teamName || req.user.teamName || 'Core Engineering' : '',
    title,
    amount: Number(amount),
    category,
    date: expenseDate,
    paymentMethod: paymentMethod || (scope === 'team' ? 'Company Card' : 'Card'),
    status: resolvedStatus,
    notes: notes || '',
    isRecurring: Boolean(isRecurring),
    recurringFrequency: resolvedFrequency,
    nextDueDate: resolvedNextDue,
  });

  res.status(201).json({
    success: true,
    message: 'Expense recorded successfully.',
    data: expense,
  });
});

const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }

  const isOwner = expense.user.toString() === req.user._id.toString();
  const isAdminEditingTeam = req.user.role === 'admin' && expense.scope === 'team';
  if (!isOwner && !isAdminEditingTeam) {
    throw new ApiError(403, 'You can only edit your own expenses or team expenses.');
  }

  const editableFields = [
    'scope',
    'teamName',
    'title',
    'amount',
    'category',
    'date',
    'paymentMethod',
    'notes',
    'isRecurring',
    'recurringFrequency',
    'nextDueDate',
  ];

  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      expense[field] = req.body[field];
    }
  }

  if (expense.scope === 'personal') {
    expense.teamName = '';
    expense.status = 'approved';
  } else if (!expense.teamName) {
    expense.teamName = req.user.teamName || 'Core Engineering';
  }

  if (expense.scope === 'team' && req.user.role !== 'admin') {
    expense.status = 'pending';
  }

  if (req.body.status !== undefined && req.user.role === 'admin') {
    expense.status = req.body.status;
  }

  if (expense.isRecurring) {
    if (!expense.recurringFrequency) {
      throw new ApiError(400, 'Please select a frequency for recurring expenses.');
    }
    if (!expense.nextDueDate) {
      expense.nextDueDate = computeNextDueDate(expense.date, expense.recurringFrequency);
    }
  } else {
    expense.recurringFrequency = null;
    expense.nextDueDate = null;
  }

  await expense.save();

  res.json({
    success: true,
    message: 'Expense updated successfully.',
    data: expense,
  });
});

const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }

  const isOwner = expense.user.toString() === req.user._id.toString();
  const isAdminDeletingTeam = req.user.role === 'admin' && expense.scope === 'team';
  if (!isOwner && !isAdminDeletingTeam) {
    throw new ApiError(403, 'You do not have permission to delete this expense.');
  }

  await expense.deleteOne();

  res.json({
    success: true,
    message: 'Expense deleted successfully.',
  });
});

const logRecurringPayment = asyncHandler(async (req, res) => {
  const template = await Expense.findById(req.params.id);
  if (!template) {
    throw new ApiError(404, 'Recurring expense not found.');
  }

  if (template.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only log payments for your own recurring items.');
  }

  if (!template.isRecurring || !template.recurringFrequency) {
    throw new ApiError(400, 'This expense is not marked as recurring.');
  }

  const paidDate = req.body.paidDate ? new Date(req.body.paidDate) : new Date();
  const baseForNext = template.nextDueDate || paidDate;
  const updatedNextDue = computeNextDueDate(baseForNext, template.recurringFrequency);

  const loggedExpense = await Expense.create({
    user: req.user._id,
    scope: template.scope,
    teamName: template.teamName,
    title: template.title,
    amount: template.amount,
    category: template.category,
    date: paidDate,
    paymentMethod: template.paymentMethod,
    status: template.scope === 'team' && req.user.role !== 'admin' ? 'pending' : 'approved',
    notes: template.notes
      ? `${template.notes} (Logged from recurring)`
      : `Logged from recurring (${template.recurringFrequency})`,
    isRecurring: false,
    recurringParentId: template._id,
  });

  template.nextDueDate = updatedNextDue;
  await template.save();

  res.status(201).json({
    success: true,
    message: 'Payment logged and next due date updated.',
    data: {
      loggedExpense,
      recurringTemplate: template,
    },
  });
});

module.exports = {
  listExpenses,
  exportExpensesCsv,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  logRecurringPayment,
};
