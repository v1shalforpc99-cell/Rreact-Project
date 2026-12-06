const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      default: null
    },
    credits: {
      type: Number,
      default: 3
    }
  },
  { timestamps: true }
);

subjectSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Subject', subjectSchema);
