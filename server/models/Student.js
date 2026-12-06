const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    rollNo: {
      type: String,
      required: true,
      trim: true
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true
    },
    section: {
      type: String,
      default: 'A'
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      default: 'Male'
    },
    dob: {
      type: Date
    },
    contact: {
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
      emergencyContact: { type: String, default: '' }
    },
    guardianInfo: {
      name: { type: String, default: '' },
      relation: { type: String, default: 'Parent' },
      phone: { type: String, default: '' },
      email: { type: String, default: '' }
    },
    admissionDate: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Suspended', 'Graduated'],
      default: 'Active',
      index: true
    },
    photoUrl: {
      type: String,
      default: ''
    },
    // Admin-managed credential: stores the raw password so admin can view/edit it
    plainPassword: {
      type: String,
      default: '',
      select: false // Hidden by default, only fetched when admin explicitly requests it
    }
  },
  { timestamps: true }
);

studentSchema.index({ rollNo: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
studentSchema.index({ rollNo: 'text', 'contact.phone': 'text' });
studentSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Student', studentSchema);
