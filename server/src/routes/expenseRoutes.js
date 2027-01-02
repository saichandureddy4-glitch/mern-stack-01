const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  EXPENSE_SCOPES,
  RECURRING_FREQUENCIES,
} = require('../models/Expense');
const {
  listExpenses,
  exportExpensesCsv,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  logRecurringPayment,
} = require('../controllers/expenseController');

const router = express.Router();

router.use(protect);

router.get('/', listExpenses);
router.get('/export/csv', exportExpensesCsv);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid expense ID.')],
  validate,
  getExpenseById
);

router.post(
  '/',
  [
    body('title').trim().isLength({ min: 2, max: 120 }).withMessage('Title must be 2–120 characters.'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0.'),
    body('category').isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category.'),
    body('scope').optional().isIn(EXPENSE_SCOPES).withMessage('Scope must be personal or team.'),
    body('teamName').optional().trim().isLength({ max: 60 }).withMessage('Team name is too long.'),
    body('date').optional().isISO8601().withMessage('Invalid date format.'),
    body('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method.'),
    body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes max 500 characters.'),
    body('isRecurring')
      .optional()
      .isBoolean()
      .withMessage('isRecurring must be boolean.')
      .toBoolean(),
    body('recurringFrequency')
      .optional({ nullable: true })
      .isIn(RECURRING_FREQUENCIES)
      .withMessage('Invalid recurring frequency.'),
    body('nextDueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid next due date.'),
  ],
  validate,
  createExpense
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid expense ID.'),
    body('title')
      .optional()
      .trim()
      .isLength({ min: 2, max: 120 })
      .withMessage('Title must be 2–120 characters.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than 0.'),
    body('category').optional().isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category.'),
    body('scope').optional().isIn(EXPENSE_SCOPES).withMessage('Scope must be personal or team.'),
    body('date').optional().isISO8601().withMessage('Invalid date format.'),
    body('paymentMethod').optional().isIn(PAYMENT_METHODS).withMessage('Invalid payment method.'),
    body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes max 500 characters.'),
    body('isRecurring')
      .optional()
      .isBoolean()
      .withMessage('isRecurring must be boolean.')
      .toBoolean(),
    body('recurringFrequency')
      .optional({ nullable: true })
      .isIn(RECURRING_FREQUENCIES)
      .withMessage('Invalid recurring frequency.'),
    body('nextDueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid next due date.'),
  ],
  validate,
  updateExpense
);

router.post(
  '/:id/log-payment',
  [
    param('id').isMongoId().withMessage('Invalid expense ID.'),
    body('paidDate').optional().isISO8601().withMessage('Invalid payment date.'),
  ],
  validate,
  logRecurringPayment
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid expense ID.')],
  validate,
  deleteExpense
);

module.exports = router;
