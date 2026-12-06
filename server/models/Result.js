const mongoose = require('mongoose');
const softDeletePlugin = require('../plugins/softDelete');

const marksItemSchema = new mongoose.Schema({
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  subjectName: String,
  maxMarks: { type: Number, default: 100 },
  marksObtained: { type: Number, required: true },
  grade: String
});

const resultSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: true,
      index: true
    },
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
    marks: [marksItemSchema],
    totalMarks: { type: Number, default: 0 },
    marksObtained: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    grade: { type: String, default: 'A' },
    rank: { type: Number, default: 1 },
    remarks: { type: String, default: 'Good performance' }
  },
  { timestamps: true }
);

resultSchema.pre('save', function (next) {
  let totalMax = 0;
  let totalEarned = 0;
  this.marks.forEach((item) => {
    totalMax += item.maxMarks || 100;
    totalEarned += item.marksObtained;
    const pct = ((item.marksObtained / (item.maxMarks || 100)) * 100);
    if (pct >= 90) item.grade = 'A+';
    else if (pct >= 80) item.grade = 'A';
    else if (pct >= 70) item.grade = 'B+';
    else if (pct >= 60) item.grade = 'B';
    else if (pct >= 50) item.grade = 'C';
    else if (pct >= 35) item.grade = 'D';
    else item.grade = 'F';
  });

  this.totalMarks = totalMax;
  this.marksObtained = totalEarned;
  this.percentage = totalMax > 0 ? Number(((totalEarned / totalMax) * 100).toFixed(2)) : 0;

  if (this.percentage >= 90) this.grade = 'A+';
  else if (this.percentage >= 80) this.grade = 'A';
  else if (this.percentage >= 70) this.grade = 'B+';
  else if (this.percentage >= 60) this.grade = 'B';
  else if (this.percentage >= 50) this.grade = 'C';
  else if (this.percentage >= 35) this.grade = 'D';
  else this.grade = 'F';

  if (typeof next === 'function') next();
});

resultSchema.plugin(softDeletePlugin);

module.exports = mongoose.model('Result', resultSchema);
