const express = require('express');
const router = express.Router();
const { getNotices, createNotice, updateNotice, deleteNotice } = require('../controllers/noticeController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.route('/')
  .get(getNotices)
  .post(allowRoles('admin', 'teacher'), createNotice);

router.route('/:id')
  .put(allowRoles('admin', 'teacher'), updateNotice)
  .delete(allowRoles('admin'), deleteNotice);

module.exports = router;
