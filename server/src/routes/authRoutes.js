const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { ALLOWED_CURRENCIES } = require('../models/User');
const {
  register,
  login,
  logout,
  getMe,
  getSession,
  updateProfile,
  changePassword,
} = require('../controllers/authController');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password')
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be at least 6 characters.'),
    body('currency').optional().isIn(ALLOWED_CURRENCIES).withMessage('Unsupported currency.'),
    body('teamName').optional().trim().isLength({ max: 60 }).withMessage('Team name is too long.'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  login
);

router.post('/logout', logout);
router.get('/me', protect, getMe);
router.get('/session', protect, getSession);

router.patch(
  '/profile',
  protect,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Name must be 2–80 characters.'),
    body('currency').optional().isIn(ALLOWED_CURRENCIES).withMessage('Unsupported currency.'),
    body('teamName').optional().trim().isLength({ max: 60 }).withMessage('Team name is too long.'),
    body('email').optional().trim().isEmail().withMessage('Please enter a valid email address.'),
  ],
  validate,
  updateProfile
);

router.patch(
  '/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be at least 6 characters.'),
  ],
  validate,
  changePassword
);

module.exports = router;
