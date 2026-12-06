const Attendance = require('../models/Attendance');
const Student = require('../models/Student');

// @desc    Get Attendance records with filters
// @route   GET /api/attendance
const getAttendance = async (req, res, next) => {
  try {
    const { studentId, classId, date, startDate, endDate } = req.query;
    const query = {};

    if (studentId) query.studentId = studentId;
    if (classId) query.classId = classId;

    if (date) {
      const d = new Date(date);
      const startOfDay = new Date(d.setHours(0, 0, 0, 0));
      const endOfDay = new Date(d.setHours(23, 59, 59, 999));
      query.date = { $gte: startOfDay, $lte: endOfDay };
    } else if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    const records = await Attendance.find(query)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name email avatar' }
      })
      .populate('classId', 'name')
      .sort('-date');

    res.json({ success: true, data: records });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk Mark or Update Attendance for a class & date
// @route   POST /api/attendance/bulk
const bulkMarkAttendance = async (req, res, next) => {
  try {
    const { classId, date, records } = req.body;
    // records: [{ studentId, status, remarks }]

    if (!classId || !date || !records || !Array.isArray(records)) {
      return res.status(400).json({ success: false, message: 'Invalid payload for bulk attendance' });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const operations = records.map((rec) => {
      return Attendance.findOneAndUpdate(
        {
          studentId: rec.studentId,
          date: targetDate
        },
        {
          studentId: rec.studentId,
          classId,
          date: targetDate,
          status: rec.status || 'Present',
          remarks: rec.remarks || '',
          markedBy: req.user._id,
          isDeleted: false
        },
        { upsert: true, new: true }
      );
    });

    const savedRecords = await Promise.all(operations);
    res.json({ success: true, count: savedRecords.length, data: savedRecords });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Student Self Attendance Overview
// @route   GET /api/attendance/student/me
const getStudentAttendanceMe = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const totalDays = await Attendance.countDocuments({ studentId: student._id });
    const presentCount = await Attendance.countDocuments({ studentId: student._id, status: 'Present' });
    const absentCount = await Attendance.countDocuments({ studentId: student._id, status: 'Absent' });
    const leaveCount = await Attendance.countDocuments({ studentId: student._id, status: 'Leave' });

    const attendancePct = totalDays > 0 ? Number(((presentCount / totalDays) * 100).toFixed(1)) : 0;

    const recentRecords = await Attendance.find({ studentId: student._id })
      .sort('-date')
      .limit(30);

    const isDefaulter = attendancePct < 75 && totalDays > 0;
    const requiredToReach75 = isDefaulter ? Math.max(1, Math.ceil((0.75 * totalDays - presentCount) / 0.25)) : 0;

    res.json({
      success: true,
      summary: {
        totalDays,
        present: presentCount,
        absent: absentCount,
        leave: leaveCount,
        percentage: attendancePct,
        isDefaulter,
        requiredToReach75
      },
      history: recentRecords
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAttendance,
  bulkMarkAttendance,
  getStudentAttendanceMe
};
