const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const feePaymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  date: { type: Date, default: Date.now },
  mode: {
    type: String,
    enum: ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Online'],
    default: 'Online'
  },
  refNo: { type: String, default: '' },
  receiptNo: { type: String, default: '' },
  remarks: { type: String, default: '' }
});

const feeSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true
    },
    feeType: {
      type: String,
      enum: ['Tuition Fee', 'Semester Fee', 'Exam Fee', 'Library Fee', 'Transport Fee', 'Hostel Fee', 'Other'],
      default: 'Semester Fee'
    },
    term: {
      type: String,
      default: 'Current Semester'
    },
    totalAmount: {
      type: Number,
      required: true
    },
    paidAmount: {
      type: Number,
      default: 0
    },
    dueAmount: {
      type: Number,
      default: function () {
        return this.totalAmount - this.paidAmount;
      }
    },
    dueDate: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ['Paid', 'Partial', 'Due', 'Overdue'],
      default: 'Due',
      index: true
    },
    payments: [feePaymentSchema]
  },
  { timestamps: true }
);

feeSchema.pre('save', function (next) {
  this.dueAmount = Math.max(0, this.totalAmount - this.paidAmount);
  if (this.paidAmount >= this.totalAmount) {
    this.status = 'Paid';
  } else if (this.paidAmount > 0) {
    this.status = 'Partial';
  } else if (new Date() > new Date(this.dueDate)) {
    this.status = 'Overdue';
  } else {
    this.status = 'Due';
  }
  if (typeof next === 'function') next();
});

feeSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Fee', feeSchema);
