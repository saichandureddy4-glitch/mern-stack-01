const { User } = require('../models/User');
const { Expense } = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getOverview = asyncHandler(async (_req, res) => {
  const [totalUsers, teamStatsAgg] = await Promise.all([
    User.countDocuments(),
    Expense.aggregate([
      { $match: { scope: 'team' } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const byStatus = { approved: 0, pending: 0, reimbursed: 0 };
  const amountByStatus = { approved: 0, pending: 0, reimbursed: 0 };

  for (const row of teamStatsAgg) {
    byStatus[row._id] = row.count;
    amountByStatus[row._id] = Number(row.totalAmount.toFixed(2));
  }

  res.json({
    success: true,
    data: {
      totalUsers,
      totalTeamExpenses: byStatus.approved + byStatus.pending + byStatus.reimbursed,
      pendingApprovals: byStatus.pending,
      pendingAmount: amountByStatus.pending,
      approvedAmount: Number((amountByStatus.approved + amountByStatus.reimbursed).toFixed(2)),
      byStatus,
    },
  });
});

const listUsers = asyncHandler(async (_req, res) => {
  const [users, countsAgg] = await Promise.all([
    User.find().sort({ createdAt: -1 }).lean(),
    Expense.aggregate([
      {
        $group: {
          _id: '$user',
          expenseCount: { $sum: 1 },
          totalSpend: { $sum: '$amount' },
        },
      },
    ]),
  ]);

  const statsMap = new Map(countsAgg.map((row) => [row._id.toString(), row]));

  const data = users.map((u) => {
    const stat = statsMap.get(u._id.toString());
    return {
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      currency: u.currency,
      teamName: u.teamName,
      createdAt: u.createdAt,
      expenseCount: stat?.expenseCount || 0,
      totalSpend: Number((stat?.totalSpend || 0).toFixed(2)),
    };
  });

  res.json({ success: true, data });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (req.params.id === req.user._id.toString() && role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own admin role.');
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  res.json({
    success: true,
    message: `Updated ${user.name}'s role to ${role}.`,
    data: user.toJSON(),
  });
});

const listTeamExpenses = asyncHandler(async (req, res) => {
  const filter = { scope: 'team' };
  if (req.query.status && ['approved', 'pending', 'reimbursed'].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const expenses = await Expense.find(filter)
    .populate('user', 'name email teamName role')
    .sort({ date: -1, createdAt: -1 })
    .limit(100);

  res.json({ success: true, data: expenses });
});

const updateExpenseStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const expense = await Expense.findById(req.params.id).populate('user', 'name email teamName');
  if (!expense) {
    throw new ApiError(404, 'Expense not found.');
  }
  if (expense.scope !== 'team') {
    throw new ApiError(400, 'Only team expenses can go through the approval workflow.');
  }

  expense.status = status;
  await expense.save();

  res.json({
    success: true,
    message: `Expense marked as ${status}.`,
    data: expense,
  });
});

module.exports = {
  getOverview,
  listUsers,
  updateUserRole,
  listTeamExpenses,
  updateExpenseStatus,
};
