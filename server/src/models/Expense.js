const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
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

const PAYMENT_METHODS = ['Card', 'UPI', 'Bank Transfer', 'Cash', 'Company Card'];
const EXPENSE_SCOPES = ['personal', 'team'];
const EXPENSE_STATUSES = ['approved', 'pending', 'reimbursed'];
const RECURRING_FREQUENCIES = ['weekly', 'monthly', 'quarterly', 'yearly'];

const expenseSchema = new mongoose.Schema(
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
      index: true,
    },
    teamName: {
      type: String,
      trim: true,
      maxlength: [60, 'Team name cannot exceed 60 characters'],
      default: '',
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [100000000, 'Amount exceeds maximum limit'],
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: [true, 'Category is required'],
      default: 'Other',
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'Card',
    },
    status: {
      type: String,
      enum: EXPENSE_STATUSES,
      default: 'approved',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    isRecurring: {
      type: Boolean,
      default: false,
      index: true,
    },
    recurringFrequency: {
      type: String,
      enum: [...RECURRING_FREQUENCIES, null],
      default: null,
    },
    nextDueDate: {
      type: Date,
      default: null,
    },
    recurringParentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Expense',
      default: null,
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

// Compound indexes tuned for dashboard analytics, filtering, and recurring queries
expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, scope: 1, category: 1, date: -1 });
expenseSchema.index({ user: 1, isRecurring: 1, nextDueDate: 1 });
expenseSchema.index({ scope: 1, status: 1, date: -1 });

const Expense = mongoose.model('Expense', expenseSchema);

module.exports = {
  Expense,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  EXPENSE_SCOPES,
  EXPENSE_STATUSES,
  RECURRING_FREQUENCIES,
};
