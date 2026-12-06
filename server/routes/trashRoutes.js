const express = require('express');
const router = express.Router();
const {
  getTrashItems,
  restoreItem,
  permanentDeleteItem
} = require('../controllers/trashController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);
router.use(allowRoles('admin'));

router.get('/', getTrashItems);
router.post('/:module/:id/restore', restoreItem);
router.delete('/:module/:id', permanentDeleteItem);

module.exports = router;
