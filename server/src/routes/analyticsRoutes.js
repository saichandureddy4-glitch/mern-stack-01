const express = require('express');
const { protect } = require('../middleware/auth');
const { getDashboardAnalytics } = require('../controllers/analyticsController');

const router = express.Router();

router.use(protect);
router.get('/dashboard', getDashboardAnalytics);

module.exports = router;
