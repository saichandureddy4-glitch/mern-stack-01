const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { ALLOWED_ROLES } = require('../models/User');
const { EXPENSE_STATUSES } = require('../models/Expense');
const {
  getOverview,
  listUsers,
  updateUserRole,
  listTeamExpenses,
  updateExpenseStatus,
} = require('../controllers/adminController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/overview', getOverview);
router.get('/users', listUsers);

router.patch(
  '/users/:id/role',
  [
    param('id').isMongoId().withMessage('Invalid user ID.'),
    body('role').isIn(ALLOWED_ROLES).withMessage('Role must be member or admin.'),
  ],
  validate,
  updateUserRole
);

router.get('/team-expenses', listTeamExpenses);

router.patch(
  '/team-expenses/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid expense ID.'),
    body('status').isIn(EXPENSE_STATUSES).withMessage('Invalid status.'),
  ],
  validate,
  updateExpenseStatus
);

module.exports = router;
