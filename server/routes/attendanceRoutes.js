const express = require('express');
const router = express.Router();
const {
  getAttendance,
  bulkMarkAttendance,
  getStudentAttendanceMe
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.get('/student/me', getStudentAttendanceMe);
router.get('/', getAttendance);
router.post('/bulk', allowRoles('admin', 'teacher'), bulkMarkAttendance);

module.exports = router;
