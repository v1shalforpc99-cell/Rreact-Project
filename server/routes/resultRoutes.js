const express = require('express');
const router = express.Router();
const {
  getResults,
  getStudentResultsMe,
  saveResult,
  downloadReportCard
} = require('../controllers/examController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.get('/student/me', getStudentResultsMe);
router.get('/:id/report-card', downloadReportCard);
router.route('/')
  .get(getResults)
  .post(allowRoles('admin', 'teacher'), saveResult);

module.exports = router;
