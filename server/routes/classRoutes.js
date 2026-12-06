const express = require('express');
const router = express.Router();
const {
  getClasses,
  createClass,
  updateClass,
  deleteClass
} = require('../controllers/classController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.route('/')
  .get(getClasses)
  .post(allowRoles('admin'), createClass);

router.route('/:id')
  .put(allowRoles('admin'), updateClass)
  .delete(allowRoles('admin'), deleteClass);

module.exports = router;
