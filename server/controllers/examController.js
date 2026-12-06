const Exam = require('../models/Exam');
const Result = require('../models/Result');
const Student = require('../models/Student');
const User = require('../models/User');
const { generateReportCard } = require('../utils/pdfGenerator');

// @desc    Get all exams
// @route   GET /api/exams
const getExams = async (req, res, next) => {
  try {
    const { classId } = req.query;
    const query = {};
    if (classId) query.classId = classId;

    const exams = await Exam.find(query).populate('classId', 'name').sort('-startDate');
    res.json({ success: true, data: exams });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Exam
// @route   POST /api/exams
const createExam = async (req, res, next) => {
  try {
    const { name, classId, term, startDate, endDate, subjects } = req.body;
    const exam = await Exam.create({
      name,
      classId,
      term,
      startDate,
      endDate,
      subjects
    });

    res.status(201).json({ success: true, data: exam });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Exam
// @route   PUT /api/exams/:id
const updateExam = async (req, res, next) => {
  try {
    const updated = await Exam.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('classId', 'name');
    if (!updated) return res.status(404).json({ success: false, message: 'Exam not found' });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete Exam
// @route   DELETE /api/exams/:id
const deleteExam = async (req, res, next) => {
  try {
    const exam = await Exam.findById(req.params.id);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });
    await exam.softDelete(req.user._id);
    res.json({ success: true, message: 'Exam moved to Trash' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Student Results
// @route   GET /api/results
const getResults = async (req, res, next) => {
  try {
    const { studentId, examId, classId } = req.query;
    const query = {};
    if (studentId) query.studentId = studentId;
    if (examId) query.examId = examId;
    if (classId) query.classId = classId;

    const results = await Result.find(query)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name email avatar' }
      })
      .populate('examId', 'name term')
      .populate('classId', 'name');

    res.json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Student Own Results
// @route   GET /api/results/student/me
const getStudentResultsMe = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const results = await Result.find({ studentId: student._id })
      .populate('examId', 'name term')
      .populate('classId', 'name')
      .sort('-createdAt');

    res.json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
};

// @desc    Enter/Save Result
// @route   POST /api/results
const saveResult = async (req, res, next) => {
  try {
    const { examId, studentId, classId, marks, remarks } = req.body;

    if (!examId || !studentId || !Array.isArray(marks) || marks.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Exam, student, and subject marks are required'
      });
    }

    // Validate marksObtained >= 0 && <= maxMarks
    for (const item of marks) {
      const max = Number(item.maxMarks ?? 100);
      const obtained = Number(item.marksObtained);
      if (isNaN(obtained) || isNaN(max) || max <= 0 || obtained < 0 || obtained > max) {
        return res.status(400).json({
          success: false,
          message: `Invalid marks for ${item.subjectName || 'subject'}: marks obtained must be between 0 and ${max}.`
        });
      }
    }

    let result = await Result.findOne({ examId, studentId });
    if (result) {
      result.marks = marks;
      if (classId) result.classId = classId;
      if (remarks) result.remarks = remarks;
      await result.save();
    } else {
      result = await Result.create({
        examId,
        studentId,
        classId,
        marks,
        remarks: remarks || 'Good'
      });
    }

    // Recalculate real ranks for all students in this exam + class
    const rankFilter = { examId };
    if (result.classId) rankFilter.classId = result.classId;
    const examResults = await Result.find(rankFilter).sort({ percentage: -1, marksObtained: -1 });

    let currentRank = 1;
    const bulkOps = examResults.map((doc, idx) => {
      if (
        idx > 0 &&
        (doc.percentage !== examResults[idx - 1].percentage ||
          doc.marksObtained !== examResults[idx - 1].marksObtained)
      ) {
        currentRank = idx + 1;
      }
      return {
        updateOne: {
          filter: { _id: doc._id },
          update: { $set: { rank: currentRank } }
        }
      };
    });

    if (bulkOps.length > 0) {
      await Result.bulkWrite(bulkOps);
    }

    const updatedResult = await Result.findById(result._id);
    res.status(201).json({ success: true, data: updatedResult });
  } catch (error) {
    next(error);
  }
};

// @desc    Download Report Card PDF
// @route   GET /api/results/:id/report-card
const downloadReportCard = async (req, res, next) => {
  try {
    const result = await Result.findById(req.params.id).populate('classId');
    if (!result) return res.status(404).json({ success: false, message: 'Result not found' });

    const exam = await Exam.findById(result.examId);
    const student = await Student.findById(result.studentId);
    const user = student ? await User.findById(student.userId) : null;

    const pdfBuffer = await generateReportCard(result, student, user, exam || { name: 'Semester Exam' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=ReportCard_${student?.rollNo || 'Student'}.pdf`
    );
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getExams,
  createExam,
  updateExam,
  deleteExam,
  getResults,
  getStudentResultsMe,
  saveResult,
  downloadReportCard
};
