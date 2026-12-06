const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true
    },
    targetAudience: {
      type: String,
      enum: ['All', 'Students', 'Teachers', 'Class Specific'],
      default: 'All'
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null
    },
    category: {
      type: String,
      enum: ['Academic', 'Holiday', 'Exam', 'Fee', 'General', 'Event'],
      default: 'General'
    },
    priority: {
      type: String,
      enum: ['Normal', 'Important', 'Urgent'],
      default: 'Normal'
    },
    attachmentUrl: {
      type: String,
      default: ''
    },
    publishDate: {
      type: Date,
      default: Date.now
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

noticeSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Notice', noticeSchema);
