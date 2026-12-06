const express = require('express');
const router = express.Router();
const {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject
} = require('../controllers/subjectController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.route('/')
  .get(getSubjects)
  .post(allowRoles('admin'), createSubject);

router.route('/:id')
  .put(allowRoles('admin'), updateSubject)
  .delete(allowRoles('admin'), deleteSubject);

module.exports = router;
