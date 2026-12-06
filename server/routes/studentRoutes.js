const express = require('express');
const router = express.Router();
const multer = require('multer');
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  exportExcel,
  downloadImportTemplate,
  importStudentsExcel,
  downloadIdCard
} = require('../controllers/studentController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

// Memory storage for Excel imports
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.use(protect);

router.get('/export/excel', allowRoles('admin', 'teacher'), exportExcel);
router.get('/import/template', allowRoles('admin'), downloadImportTemplate);
router.post('/import/excel', allowRoles('admin'), upload.single('file'), importStudentsExcel);

router.route('/')
  .get(getStudents)
  .post(allowRoles('admin'), createStudent);

router.get('/:id/id-card', allowRoles('admin', 'teacher', 'student'), downloadIdCard);

router.route('/:id')
  .get(getStudentById)
  .put(allowRoles('admin', 'student'), updateStudent)
  .delete(allowRoles('admin'), deleteStudent);

module.exports = router;
