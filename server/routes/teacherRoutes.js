const express = require('express');
const router = express.Router();
const {
  getTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher
} = require('../controllers/teacherController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.route('/')
  .get(getTeachers)
  .post(allowRoles('admin'), createTeacher);

router.route('/:id')
  .put(allowRoles('admin'), updateTeacher)
  .delete(allowRoles('admin'), deleteTeacher);

module.exports = router;
