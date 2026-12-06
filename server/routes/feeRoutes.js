const express = require('express');
const router = express.Router();
const {
  getFees,
  getStudentFeesMe,
  recordPayment,
  downloadReceipt,
  createFee,
  exportExcel,
  deleteFee
} = require('../controllers/feeController');
const { protect } = require('../middleware/auth');
const { allowRoles } = require('../middleware/role');

router.use(protect);

router.get('/student/me', getStudentFeesMe);
router.get('/export/excel', allowRoles('admin'), exportExcel);
router.get('/:id/receipt', downloadReceipt);
router.post('/:id/payment', recordPayment);
router.delete('/:id', allowRoles('admin'), deleteFee);

router.route('/')
  .get(getFees)
  .post(allowRoles('admin'), createFee);

module.exports = router;
