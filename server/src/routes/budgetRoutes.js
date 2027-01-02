const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { BUDGET_CATEGORIES } = require('../models/Budget');
const { EXPENSE_SCOPES } = require('../models/Expense');
const { MONTH_REGEX } = require('../utils/dateUtils');
const { listBudgets, upsertBudget, deleteBudget } = require('../controllers/budgetController');

const router = express.Router();

router.use(protect);

router.get('/', listBudgets);

router.put(
  '/',
  [
    body('scope').optional().isIn(EXPENSE_SCOPES).withMessage('Scope must be personal or team.'),
    body('category').isIn(BUDGET_CATEGORIES).withMessage('Invalid budget category.'),
    body('month')
      .optional()
      .matches(MONTH_REGEX)
      .withMessage('Month must be in YYYY-MM format.'),
    body('limitAmount').isFloat({ min: 1 }).withMessage('Budget limit must be at least 1.'),
  ],
  validate,
  upsertBudget
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid budget ID.')],
  validate,
  deleteBudget
);

module.exports = router;
