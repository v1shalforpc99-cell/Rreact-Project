const express = require('express');
const router = express.Router();
const { getTimetable, saveTimetable, deleteTimetable } = require('../controllers/timetableController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.route('/')
  .get(getTimetable)
  .post(allowRoles('admin', 'teacher'), saveTimetable);

router.route('/:id')
  .delete(allowRoles('admin', 'teacher'), deleteTimetable);

module.exports = router;
