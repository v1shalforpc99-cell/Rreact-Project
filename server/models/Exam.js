const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const examSubjectScheduleSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  subjectName: String,
  date: {
    type: Date,
    required: true
  },
  startTime: {
    type: String,
    default: '10:00 AM'
  },
  endTime: {
    type: String,
    default: '12:00 PM'
  },
  roomNo: {
    type: String,
    default: 'Hall A'
  },
  maxMarks: {
    type: Number,
    default: 100
  },
  passingMarks: {
    type: Number,
    default: 35
  }
});

const examSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true
    },
    term: {
      type: String,
      default: 'Semester End'
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    subjects: [examSubjectScheduleSchema],
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed'],
      default: 'Upcoming'
    }
  },
  { timestamps: true }
);

examSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Exam', examSchema);
