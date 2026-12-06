const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const teacherSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    employeeId: {
      type: String,
      required: true,
      trim: true
    },
    specialization: {
      type: String,
      default: ''
    },
    assignedClasses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class'
      }
    ],
    subjectIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject'
      }
    ],
    joiningDate: {
      type: Date,
      default: Date.now
    },
    phone: {
      type: String,
      default: ''
    },
    qualification: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

teacherSchema.index({ employeeId: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
teacherSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Teacher', teacherSchema);
