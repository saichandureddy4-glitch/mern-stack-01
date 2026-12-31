const mongoose = require('mongoose');
const { EXPENSE_CATEGORIES, EXPENSE_SCOPES } = require('./Expense');

const BUDGET_CATEGORIES = ['Overall', ...EXPENSE_CATEGORIES];

const budgetSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    scope: {
      type: String,
      enum: EXPENSE_SCOPES,
      default: 'personal',
    },
    category: {
      type: String,
      enum: BUDGET_CATEGORIES,
      required: [true, 'Budget category is required'],
    },
    month: {
      type: String,
      required: [true, 'Month (YYYY-MM) is required'],
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format'],
    },
    limitAmount: {
      type: Number,
      required: [true, 'Budget limit is required'],
      min: [1, 'Budget limit must be at least 1'],
      max: [100000000, 'Budget limit exceeds maximum allowed value'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate budgets for the same user, scope, category, and month
budgetSchema.index({ user: 1, scope: 1, category: 1, month: 1 }, { unique: true });

const Budget = mongoose.model('Budget', budgetSchema);

module.exports = { Budget, BUDGET_CATEGORIES };
