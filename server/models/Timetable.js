const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const slotSchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    required: true
  },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  subjectName: String,
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher'
  },
  teacherName: String,
  roomNo: { type: String, default: 'Room 101' }
});

const timetableSchema = new mongoose.Schema(
  {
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
    slots: [slotSchema]
  },
  { timestamps: true }
);

timetableSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Timetable', timetableSchema);
