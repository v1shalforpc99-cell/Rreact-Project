const express = require('express');
const router = express.Router();
const { getAdminDashboard, getStudentDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.get('/admin', allowRoles('admin', 'teacher'), getAdminDashboard);
router.get('/student', allowRoles('student'), getStudentDashboard);

module.exports = router;
