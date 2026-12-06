const express = require('express');
const router = express.Router();
const {
  getAttendanceReport,
  getAttendancePdfReport,
  exportAttendanceReportPdf,
  getFeeReport,
  exportFeeReportPdf,
  getAcademicReport,
  exportAcademicReportPdf
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);
router.use(allowRoles('admin', 'teacher'));

router.get('/attendance/pdf', getAttendancePdfReport);
router.get('/attendance/export-pdf', exportAttendanceReportPdf);
router.get('/attendance', getAttendanceReport);

router.get('/fees/export-pdf', exportFeeReportPdf);
router.get('/fees', getFeeReport);

router.get('/academic/export-pdf', exportAcademicReportPdf);
router.get('/academic', getAcademicReport);

module.exports = router;
