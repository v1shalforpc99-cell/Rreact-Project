const express = require('express');
const router = express.Router();
const { getExams, createExam, updateExam, deleteExam } = require('../controllers/examController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.route('/')
  .get(getExams)
  .post(allowRoles('admin'), createExam);

router.route('/:id')
  .put(allowRoles('admin'), updateExam)
  .delete(allowRoles('admin'), deleteExam);

module.exports = router;
