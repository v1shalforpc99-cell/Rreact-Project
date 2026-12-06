const Fee = require('../models/Fee');
const Student = require('../models/Student');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { generateFeeReceipt } = require('../utils/pdfGenerator');
const { exportFeesExcel } = require('../utils/excelGenerator');

// @desc    Get all fees with filters
// @route   GET /api/fees
const getFees = async (req, res, next) => {
  try {
    // Auto-sync Overdue status when dueDate has passed and balance remains unpaid
    await Fee.updateMany(
      { dueAmount: { $gt: 0 }, dueDate: { $lt: new Date() }, status: 'Due' },
      { $set: { status: 'Overdue' } }
    );

    const { status, classId, search, page = 1, limit = 50 } = req.query;
    const query = {};

    if (status) query.status = status;
    if (classId) query.classId = classId;

    // Support searching by student name, email, or rollNo
    if (search) {
      const userMatches = await User.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');
      const userIds = userMatches.map((u) => u._id);

      const studentMatches = await Student.find({
        $or: [
          { rollNo: { $regex: search, $options: 'i' } },
          { userId: { $in: userIds } }
        ]
      }).select('_id');
      query.studentId = { $in: studentMatches.map((s) => s._id) };
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const totalRecords = await Fee.countDocuments(query);
    const totalPages = Math.ceil(totalRecords / limitNum);

    const fees = await Fee.find(query)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name email avatar' }
      })
      .populate('classId', 'name courseFee')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum);

    // Compute accurate ledger summary across all matching fees
    const allMatchingFees = await Fee.find(query).select('totalAmount paidAmount dueAmount status').lean();
    let totalExpected = 0;
    let totalCollected = 0;
    let totalPendingDue = 0;
    let totalOverdue = 0;
    allMatchingFees.forEach((f) => {
      totalExpected += f.totalAmount || 0;
      totalCollected += f.paidAmount || 0;
      totalPendingDue += f.dueAmount || 0;
      if (f.status === 'Overdue') totalOverdue += f.dueAmount || 0;
    });

    res.json({
      success: true,
      data: fees,
      summary: {
        totalExpected,
        totalCollected,
        totalPendingDue,
        totalOverdue
      },
      pagination: {
        totalRecords,
        totalPages,
        currentPage: pageNum,
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get student's own fees
// @route   GET /api/fees/student/me
const getStudentFeesMe = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student record not found' });
    }

    await Fee.updateMany(
      { studentId: student._id, dueAmount: { $gt: 0 }, dueDate: { $lt: new Date() }, status: 'Due' },
      { $set: { status: 'Overdue' } }
    );

    const fees = await Fee.find({ studentId: student._id })
      .populate('classId', 'name')
      .sort('-createdAt');

    // Aggregate totals
    let totalFee = 0;
    let paidAmount = 0;
    let dueAmount = 0;
    let overdue = 0;

    fees.forEach((f) => {
      totalFee += f.totalAmount;
      paidAmount += f.paidAmount;
      dueAmount += f.dueAmount;
      if (f.status === 'Overdue') {
        overdue += f.dueAmount;
      }
    });

    res.json({
      success: true,
      summary: {
        totalFee,
        paidAmount,
        dueAmount,
        overdue,
        paidPercentage: totalFee > 0 ? Number(((paidAmount / totalFee) * 100).toFixed(0)) : 0
      },
      data: fees
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Record a Fee Payment
// @route   POST /api/fees/:id/payment
const recordPayment = async (req, res, next) => {
  try {
    const { amount, mode = 'Online', refNo, remarks } = req.body;
    const fee = await Fee.findById(req.params.id);

    if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found' });

    if (fee.dueAmount <= 0 || fee.status === 'Paid') {
      return res.status(400).json({ success: false, message: 'This fee invoice is already fully paid.' });
    }

    const paymentAmount = Number(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Please provide a valid payment amount' });
    }

    if (paymentAmount > fee.dueAmount) {
      return res.status(400).json({
        success: false,
        message: `Payment amount (₹${paymentAmount.toLocaleString('en-IN')}) cannot exceed the remaining due balance (₹${fee.dueAmount.toLocaleString('en-IN')}).`
      });
    }

    const receiptNo = `REC-${Date.now().toString().slice(-6)}`;

    fee.payments.push({
      amount: paymentAmount,
      date: new Date(),
      mode,
      refNo: refNo || `TXN-${Date.now().toString().slice(-8)}`,
      receiptNo,
      remarks: remarks || ''
    });

    fee.paidAmount += paymentAmount;
    await fee.save();

    await AuditLog.create({
      action: 'FEE_PAYMENT_RECORDED',
      entityType: 'Fee',
      entityId: fee._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { amount: paymentAmount, receiptNo }
    });

    const updated = await Fee.findById(fee._id)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name email' }
      })
      .populate('classId', 'name');

    res.json({ success: true, data: updated, receiptNo });
  } catch (error) {
    next(error);
  }
};

// @desc    Download Fee Receipt PDF
// @route   GET /api/fees/:id/receipt
const downloadReceipt = async (req, res, next) => {
  try {
    const fee = await Fee.findById(req.params.id).populate('classId');
    if (!fee) return res.status(404).json({ success: false, message: 'Fee record not found' });

    let student = null;
    try {
      student = await Student.findById(fee.studentId).withDeleted().populate('userId', 'name email');
    } catch {
      student = await Student.findById(fee.studentId).populate('userId', 'name email');
    }
    const user = student?.userId ? await User.findById(student.userId) : null;

    const pdfBuffer = await generateFeeReceipt(fee, student, user);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=Receipt_${student?.rollNo || 'Student'}.pdf`
    );
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Create / Assign Fee
// @route   POST /api/fees
const createFee = async (req, res, next) => {
  try {
    const { studentId, classId, feeType, term, totalAmount, dueDate } = req.body;
    const fee = await Fee.create({
      studentId,
      classId,
      feeType,
      term,
      totalAmount,
      dueDate
    });

    res.status(201).json({ success: true, data: fee });
  } catch (error) {
    next(error);
  }
};

// @desc    Export Fee Ledger
// @route   GET /api/fees/export/excel
const exportExcel = async (req, res, next) => {
  try {
    const fees = await Fee.find({})
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name email' }
      })
      .populate('classId', 'name');

    const buffer = await exportFeesExcel(fees);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename=Fee_Defaulters_Ledger.xlsx');
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a Fee Record
// @route   DELETE /api/fees/:id (or /api/v1/fees/:id)
const deleteFee = async (req, res, next) => {
  try {
    const fee = await Fee.findById(req.params.id);
    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee record not found' });
    }

    await fee.softDelete(req.user._id);

    try {
      await AuditLog.create({
        action: 'SOFT_DELETE_FEE',
        entityType: 'Fee',
        entityId: fee._id,
        performedBy: req.user._id,
        performedByName: req.user.name,
        details: {
          studentId: fee.studentId,
          totalAmount: fee.totalAmount,
          paidAmount: fee.paidAmount,
          feeType: fee.feeType
        }
      });
    } catch (auditErr) {
      console.error('AuditLog error:', auditErr.message);
    }

    res.json({
      success: true,
      message: 'Fee record deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFees,
  getStudentFeesMe,
  recordPayment,
  downloadReceipt,
  createFee,
  exportExcel,
  deleteFee
};
