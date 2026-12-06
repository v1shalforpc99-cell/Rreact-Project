const mongoose = require('mongoose');
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const Result = require('../models/Result');
const Exam = require('../models/Exam');
const Class = require('../models/Class');
const {
  generateAttendancePdfReport,
  generateStructuredReportPdf
} = require('../utils/pdfGenerator');

// @desc    Get Attendance Report (aggregated data with filters)
// @route   GET /api/reports/attendance or /api/v1/reports/attendance
const getAttendanceReport = async (req, res, next) => {
  try {
    const { classId, dateFrom, dateTo, startDate: qStartDate, endDate: qEndDate, page = 1, limit = 15 } = req.query;

    const fromParam = qStartDate || dateFrom;
    const toParam = qEndDate || dateTo;

    // Date range defaults: last 30 days
    const endDate = toParam ? new Date(toParam) : new Date();
    endDate.setHours(23, 59, 59, 999);
    const startDate = fromParam ? new Date(fromParam) : new Date(endDate.getTime() - 30 * 86400000);
    startDate.setHours(0, 0, 0, 0);

    // 1. Fetch only active students matching class filter (if provided)
    const studentFilter = { isDeleted: false, status: 'Active' };
    if (classId) {
      studentFilter.classId = new mongoose.Types.ObjectId(classId);
    }

    const activeStudents = await Student.find(studentFilter)
      .populate('userId', 'name email avatar')
      .populate('classId', 'name')
      .lean();

    // Only keep students with valid user account
    const validStudents = activeStudents.filter((s) => s.userId && s.userId.name);
    const validStudentIds = validStudents.map((s) => s._id);

    // If no active students exist in this class/filter, return clean empty state
    if (validStudentIds.length === 0) {
      return res.json({
        success: true,
        summary: {
          totalRecords: 0,
          presentCount: 0,
          absentCount: 0,
          leaveCount: 0,
          attendanceRate: 0
        },
        students: [],
        dailyTrend: [],
        pagination: {
          totalRecords: 0,
          totalPages: 0,
          currentPage: parseInt(page, 10),
          limit: parseInt(limit, 10)
        },
        dateRange: { from: startDate, to: endDate }
      });
    }

    // 2. Build attendance match condition
    const matchConditions = {
      studentId: { $in: validStudentIds },
      date: { $gte: startDate, $lte: endDate },
      isDeleted: false
    };
    if (classId) {
      matchConditions.classId = new mongoose.Types.ObjectId(classId);
    }

    // 3. Summary stats aggregation across all filtered active students
    const summaryResult = await Attendance.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          presentCount: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$status', regex: /^present$/i } }, 1, 0]
            }
          },
          absentCount: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$status', regex: /^absent$/i } }, 1, 0]
            }
          },
          leaveCount: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$status', regex: /^leave$/i } }, 1, 0]
            }
          }
        }
      }
    ]);

    const summary = summaryResult[0] || {
      totalRecords: 0,
      presentCount: 0,
      absentCount: 0,
      leaveCount: 0
    };
    summary.attendanceRate = summary.totalRecords > 0
      ? Number(((summary.presentCount / summary.totalRecords) * 100).toFixed(1))
      : 0;

    // If no attendance records found at all, return empty state
    if (summary.totalRecords === 0) {
      return res.json({
        success: true,
        summary,
        students: [],
        dailyTrend: [],
        pagination: {
          totalRecords: 0,
          totalPages: 0,
          currentPage: parseInt(page, 10),
          limit: parseInt(limit, 10)
        },
        dateRange: { from: startDate, to: endDate }
      });
    }

    // 4. Per-student breakdown aggregation
    const perStudentAgg = await Attendance.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: '$studentId',
          totalDays: { $sum: 1 },
          presentDays: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$status', regex: /^present$/i } }, 1, 0]
            }
          },
          absentDays: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$status', regex: /^absent$/i } }, 1, 0]
            }
          },
          leaveDays: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$status', regex: /^leave$/i } }, 1, 0]
            }
          }
        }
      }
    ]);

    const statsMap = new Map();
    perStudentAgg.forEach((p) => statsMap.set(p._id.toString(), p));

    // Build student rows ONLY for students with actual attendance records in this range
    const studentRows = [];
    for (const st of validStudents) {
      const stats = statsMap.get(st._id.toString());
      if (stats && stats.totalDays > 0) {
        const attendancePercent = Number(((stats.presentDays / stats.totalDays) * 100).toFixed(1));
        studentRows.push({
          _id: st._id,
          studentName: st.userId.name,
          rollNo: st.rollNo || 'N/A',
          className: st.classId?.name || 'Class',
          section: st.section || 'A',
          avatar: st.photoUrl || st.userId.avatar || '',
          totalDays: stats.totalDays,
          presentDays: stats.presentDays,
          absentDays: stats.absentDays,
          leaveDays: stats.leaveDays,
          attendancePercent
        });
      }
    }

    // Sort by attendancePercent desc, then presentDays desc
    studentRows.sort((a, b) => b.attendancePercent - a.attendancePercent || b.presentDays - a.presentDays);

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const total = studentRows.length;
    const paginatedStudents = studentRows.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    // 5. Daily trend for mini chart
    const trendPipeline = [
      { $match: matchConditions },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: 1 },
          present: {
            $sum: {
              $cond: [{ $regexMatch: { input: '$status', regex: /^present$/i } }, 1, 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
      {
        $project: {
          date: '$_id',
          rate: {
            $cond: [
              { $gt: ['$total', 0] },
              { $round: [{ $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 1] },
              0
            ]
          }
        }
      }
    ];

    const dailyTrend = await Attendance.aggregate(trendPipeline);

    res.json({
      success: true,
      summary,
      students: paginatedStudents,
      dailyTrend,
      pagination: {
        totalRecords: total,
        totalPages: Math.ceil(total / limitNum) || 1,
        currentPage: pageNum,
        limit: limitNum
      },
      dateRange: { from: startDate, to: endDate }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Fee Collection Report (aggregated data with filters)
// @route   GET /api/reports/fees
const getFeeReport = async (req, res, next) => {
  try {
    const { classId, status, page = 1, limit = 15 } = req.query;

    const matchConditions = { isDeleted: false };
    if (classId) matchConditions.classId = new mongoose.Types.ObjectId(classId);
    if (status) matchConditions.status = status;

    // Summary stats
    const summaryPipeline = [
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalFees: { $sum: '$totalAmount' },
          totalCollected: { $sum: '$paidAmount' },
          totalDues: { $sum: '$dueAmount' },
          totalRecords: { $sum: 1 },
          paidCount: { $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] } },
          partialCount: { $sum: { $cond: [{ $eq: ['$status', 'Partial'] }, 1, 0] } },
          dueCount: { $sum: { $cond: [{ $eq: ['$status', 'Due'] }, 1, 0] } },
          overdueCount: { $sum: { $cond: [{ $eq: ['$status', 'Overdue'] }, 1, 0] } }
        }
      }
    ];

    const summaryResult = await Fee.aggregate(summaryPipeline);
    const summary = summaryResult[0] || {
      totalFees: 0, totalCollected: 0, totalDues: 0, totalRecords: 0,
      paidCount: 0, partialCount: 0, dueCount: 0, overdueCount: 0
    };
    summary.collectionRate = summary.totalFees > 0
      ? Number(((summary.totalCollected / summary.totalFees) * 100).toFixed(1))
      : 0;

    // Per-student fee records with pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    const totalRecords = await Fee.countDocuments(matchConditions);
    const records = await Fee.find(matchConditions)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name avatar' },
        select: 'rollNo section'
      })
      .populate('classId', 'name')
      .sort({ dueAmount: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    // Format records
    const feeRecords = records.map(r => ({
      _id: r._id,
      studentName: r.studentId?.userId?.name || 'N/A',
      rollNo: r.studentId?.rollNo || 'N/A',
      avatar: r.studentId?.userId?.avatar || '',
      className: r.classId?.name || 'N/A',
      section: r.studentId?.section || '',
      feeType: r.feeType,
      totalAmount: r.totalAmount,
      paidAmount: r.paidAmount,
      dueAmount: r.dueAmount,
      status: r.status,
      dueDate: r.dueDate,
      paymentsCount: r.payments?.length || 0,
      lastPaymentDate: r.payments?.length > 0
        ? r.payments[r.payments.length - 1].date
        : null
    }));

    // Fee type breakdown for chart
    const feeTypeBreakdown = await Fee.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: '$feeType',
          collected: { $sum: '$paidAmount' },
          pending: { $sum: '$dueAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { collected: -1 } }
    ]);

    res.json({
      success: true,
      summary,
      feeRecords,
      feeTypeBreakdown,
      pagination: {
        totalRecords,
        totalPages: Math.ceil(totalRecords / limitNum),
        currentPage: pageNum,
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Academic / Exam Performance Report (aggregated data with filters)
// @route   GET /api/reports/academic
const getAcademicReport = async (req, res, next) => {
  try {
    const { classId, examId, page = 1, limit = 15 } = req.query;

    const matchConditions = { isDeleted: false };
    if (classId) matchConditions.classId = new mongoose.Types.ObjectId(classId);
    if (examId) matchConditions.examId = new mongoose.Types.ObjectId(examId);

    // Summary stats
    const summaryPipeline = [
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          avgPercentage: { $avg: '$percentage' },
          highestPercentage: { $max: '$percentage' },
          lowestPercentage: { $min: '$percentage' },
          passCount: { $sum: { $cond: [{ $gte: ['$percentage', 35] }, 1, 0] } },
          failCount: { $sum: { $cond: [{ $lt: ['$percentage', 35] }, 1, 0] } },
          distinctionCount: { $sum: { $cond: [{ $gte: ['$percentage', 75] }, 1, 0] } }
        }
      }
    ];

    const summaryResult = await Result.aggregate(summaryPipeline);
    const summary = summaryResult[0] || {
      totalStudents: 0, avgPercentage: 0, highestPercentage: 0,
      lowestPercentage: 0, passCount: 0, failCount: 0, distinctionCount: 0
    };
    summary.avgPercentage = Number(summary.avgPercentage?.toFixed(1) || 0);
    summary.passRate = summary.totalStudents > 0
      ? Number(((summary.passCount / summary.totalStudents) * 100).toFixed(1))
      : 0;

    // Per-student results with pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    const totalRecords = await Result.countDocuments(matchConditions);
    const results = await Result.find(matchConditions)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name avatar' },
        select: 'rollNo section'
      })
      .populate('classId', 'name')
      .populate('examId', 'name term')
      .sort({ percentage: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    const studentResults = results.map((r, idx) => ({
      _id: r._id,
      rank: (pageNum - 1) * limitNum + idx + 1,
      studentName: r.studentId?.userId?.name || 'N/A',
      rollNo: r.studentId?.rollNo || 'N/A',
      avatar: r.studentId?.userId?.avatar || '',
      className: r.classId?.name || 'N/A',
      section: r.studentId?.section || '',
      examName: r.examId?.name || 'N/A',
      totalMarks: r.totalMarks,
      marksObtained: r.marksObtained,
      percentage: r.percentage,
      grade: r.grade,
      subjectCount: r.marks?.length || 0
    }));

    // Grade distribution for chart
    const gradeDistribution = await Result.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: '$grade',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Exams list for filter
    const exams = await Exam.find({}).select('name term classId').populate('classId', 'name').lean();

    res.json({
      success: true,
      summary,
      studentResults,
      gradeDistribution,
      exams,
      pagination: {
        totalRecords,
        totalPages: Math.ceil(totalRecords / limitNum),
        currentPage: pageNum,
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download Attendance PDF Report (Fixes Issue A.2)
// @route   GET /api/reports/attendance/pdf
const getAttendancePdfReport = async (req, res, next) => {
  try {
    const { classId, date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const matchConditions = {
      date: { $gte: startOfDay, $lte: endOfDay },
      isDeleted: false
    };

    let className = 'All Classes';
    if (classId) {
      matchConditions.classId = new mongoose.Types.ObjectId(classId);
      const classDoc = await Class.findById(classId);
      if (classDoc) className = classDoc.name;
    }

    const records = await Attendance.find(matchConditions)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name email' }
      })
      .populate('classId', 'name')
      .sort('studentId');

    const presentCount = records.filter((r) => r.status === 'Present').length;
    const absentCount = records.filter((r) => r.status === 'Absent').length;
    const leaveCount = records.filter((r) => r.status === 'Leave').length;

    const dateStr = startOfDay.toLocaleDateString('en-GB');
    const pdfBuffer = await generateAttendancePdfReport(records, className, dateStr, {
      presentCount,
      absentCount,
      leaveCount
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=Attendance_Report_${className.replace(/\s+/g, '_')}_${dateStr.replace(/\//g, '-')}.pdf`
    );
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Export Aggregated Attendance Report PDF (Reports Center)
// @route   GET /api/reports/attendance/export-pdf
const exportAttendanceReportPdf = async (req, res, next) => {
  try {
    const { classId, dateFrom, dateTo, startDate: qStartDate, endDate: qEndDate } = req.query;
    const fromParam = qStartDate || dateFrom;
    const toParam = qEndDate || dateTo;

    const endDate = toParam ? new Date(toParam) : new Date();
    endDate.setHours(23, 59, 59, 999);
    const startDate = fromParam ? new Date(fromParam) : new Date(endDate.getTime() - 30 * 86400000);
    startDate.setHours(0, 0, 0, 0);

    const studentFilter = { isDeleted: false, status: 'Active' };
    let className = 'All Classes';
    if (classId) {
      studentFilter.classId = new mongoose.Types.ObjectId(classId);
      const clsDoc = await Class.findById(classId).lean();
      if (clsDoc) className = clsDoc.name;
    }

    const activeStudents = await Student.find(studentFilter)
      .populate('userId', 'name')
      .populate('classId', 'name')
      .lean();
    const validStudents = activeStudents.filter((s) => s.userId && s.userId.name);
    const validStudentIds = validStudents.map((s) => s._id);

    const matchConditions = {
      date: { $gte: startDate, $lte: endDate },
      studentId: { $in: validStudentIds },
      isDeleted: false
    };
    if (classId) matchConditions.classId = new mongoose.Types.ObjectId(classId);

    const summaryAgg = await Attendance.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalRecords: { $sum: 1 },
          presentCount: { $sum: { $cond: [{ $regexMatch: { input: '$status', regex: /^present$/i } }, 1, 0] } },
          absentCount: { $sum: { $cond: [{ $regexMatch: { input: '$status', regex: /^absent$/i } }, 1, 0] } },
          leaveCount: { $sum: { $cond: [{ $regexMatch: { input: '$status', regex: /^leave$/i } }, 1, 0] } }
        }
      }
    ]);

    const summary = summaryAgg[0] || { totalRecords: 0, presentCount: 0, absentCount: 0, leaveCount: 0 };
    const rate = summary.totalRecords > 0 ? Number(((summary.presentCount / summary.totalRecords) * 100).toFixed(1)) : 0;

    const perStudentAgg = await Attendance.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: '$studentId',
          totalDays: { $sum: 1 },
          presentDays: { $sum: { $cond: [{ $regexMatch: { input: '$status', regex: /^present$/i } }, 1, 0] } },
          absentDays: { $sum: { $cond: [{ $regexMatch: { input: '$status', regex: /^absent$/i } }, 1, 0] } },
          leaveDays: { $sum: { $cond: [{ $regexMatch: { input: '$status', regex: /^leave$/i } }, 1, 0] } }
        }
      }
    ]);
    const statsMap = new Map(perStudentAgg.map((r) => [r._id.toString(), r]));

    const rows = [];
    validStudents.forEach((st) => {
      const stStats = statsMap.get(st._id.toString());
      if (stStats && stStats.totalDays > 0) {
        const pct = Number(((stStats.presentDays / stStats.totalDays) * 100).toFixed(1));
        rows.push({
          studentName: { text: st.userId.name, bold: true },
          rollNo: st.rollNo || 'N/A',
          className: `${st.classId?.name || 'Class'} (${st.section || 'A'})`,
          presentDays: { text: stStats.presentDays, color: '#059669', bold: true },
          absentDays: { text: stStats.absentDays, color: '#DC2626', bold: true },
          leaveDays: stStats.leaveDays,
          pct: { text: `${pct}%`, bold: true },
          eligibility: pct < 75
            ? { text: 'Defaulter (<75%)', color: '#DC2626', bold: true }
            : { text: 'Eligible', color: '#059669', bold: true },
          _sortPct: pct
        });
      }
    });
    rows.sort((a, b) => b._sortPct - a._sortPct);

    const pdfBuffer = await generateStructuredReportPdf({
      title: 'Attendance & Eligibility Report',
      subtitle: 'Student-wise presence summary and 75% exam eligibility status',
      metaLines: [
        `Class: ${className}`,
        `Period: ${startDate.toLocaleDateString('en-GB')} - ${endDate.toLocaleDateString('en-GB')}`,
        `Generated: ${new Date().toLocaleDateString('en-GB')}`
      ],
      kpis: [
        { label: 'Total Records', value: summary.totalRecords },
        { label: 'Present', value: summary.presentCount, color: '#059669' },
        { label: 'Absent', value: summary.absentCount, color: '#DC2626' },
        { label: 'On Leave', value: summary.leaveCount, color: '#D97706' },
        { label: 'Overall Rate', value: `${rate}%`, color: '#2563EB' }
      ],
      columns: [
        { header: 'Student Name', key: 'studentName', width: 120 },
        { header: 'Roll No', key: 'rollNo', width: 65 },
        { header: 'Class', key: 'className', width: 95 },
        { header: 'Present', key: 'presentDays', width: 48, align: 'right' },
        { header: 'Absent', key: 'absentDays', width: 45, align: 'right' },
        { header: 'Leave', key: 'leaveDays', width: 40, align: 'right' },
        { header: 'Rate', key: 'pct', width: 45, align: 'right' },
        { header: 'Eligibility', key: 'eligibility', width: 65, align: 'right' }
      ],
      rows
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ASMS_Attendance_Report.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Export Fee Collection & Dues Report PDF (Reports Center)
// @route   GET /api/reports/fees/export-pdf
const exportFeeReportPdf = async (req, res, next) => {
  try {
    const { classId, status } = req.query;
    const matchConditions = { isDeleted: false };
    let className = 'All Classes';
    if (classId) {
      matchConditions.classId = new mongoose.Types.ObjectId(classId);
      const clsDoc = await Class.findById(classId).lean();
      if (clsDoc) className = clsDoc.name;
    }
    if (status) matchConditions.status = status;

    const summaryAgg = await Fee.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalFees: { $sum: '$totalAmount' },
          totalCollected: { $sum: '$paidAmount' },
          totalDues: { $sum: '$dueAmount' },
          overdueCount: { $sum: { $cond: [{ $eq: ['$status', 'Overdue'] }, 1, 0] } }
        }
      }
    ]);
    const summary = summaryAgg[0] || { totalFees: 0, totalCollected: 0, totalDues: 0, overdueCount: 0 };
    const rate = summary.totalFees > 0 ? Number(((summary.totalCollected / summary.totalFees) * 100).toFixed(1)) : 0;

    const records = await Fee.find(matchConditions)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name' },
        select: 'rollNo section'
      })
      .populate('classId', 'name')
      .sort({ dueAmount: -1 })
      .lean();

    const rows = records.map((r) => ({
      studentName: { text: r.studentId?.userId?.name || 'N/A', bold: true },
      rollNo: r.studentId?.rollNo || 'N/A',
      className: r.classId?.name || 'N/A',
      feeType: r.feeType || 'Semester Fee',
      totalAmount: `Rs. ${(r.totalAmount || 0).toLocaleString('en-IN')}`,
      paidAmount: { text: `Rs. ${(r.paidAmount || 0).toLocaleString('en-IN')}`, color: '#059669', bold: true },
      dueAmount: {
        text: r.dueAmount > 0 ? `Rs. ${r.dueAmount.toLocaleString('en-IN')}` : '—',
        color: r.dueAmount > 0 ? '#DC2626' : '#64748B',
        bold: r.dueAmount > 0
      },
      status: {
        text: r.status,
        color: r.status === 'Paid' ? '#059669' : r.status === 'Overdue' ? '#DC2626' : '#D97706',
        bold: true
      }
    }));

    const pdfBuffer = await generateStructuredReportPdf({
      title: 'Fee Collection & Dues Report',
      subtitle: 'Course fee ledger, collected revenue, and pending student balances',
      metaLines: [
        `Class: ${className}`,
        `Status Filter: ${status || 'All Statuses'}`,
        `Generated: ${new Date().toLocaleDateString('en-GB')}`
      ],
      kpis: [
        { label: 'Total Expected', value: `Rs. ${summary.totalFees.toLocaleString('en-IN')}` },
        { label: 'Total Collected', value: `Rs. ${summary.totalCollected.toLocaleString('en-IN')}`, color: '#059669' },
        { label: 'Pending Dues', value: `Rs. ${summary.totalDues.toLocaleString('en-IN')}`, color: '#DC2626' },
        { label: 'Collection Rate', value: `${rate}%`, color: '#2563EB' },
        { label: 'Overdue Records', value: summary.overdueCount, color: '#D97706' }
      ],
      columns: [
        { header: 'Student Name', key: 'studentName', width: 105 },
        { header: 'Roll No', key: 'rollNo', width: 55 },
        { header: 'Class', key: 'className', width: 70 },
        { header: 'Fee Type', key: 'feeType', width: 70 },
        { header: 'Total', key: 'totalAmount', width: 60, align: 'right' },
        { header: 'Paid', key: 'paidAmount', width: 60, align: 'right' },
        { header: 'Due', key: 'dueAmount', width: 60, align: 'right' },
        { header: 'Status', key: 'status', width: 43, align: 'right' }
      ],
      rows
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ASMS_Fee_Report.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Export Academic Performance Report PDF (Reports Center)
// @route   GET /api/reports/academic/export-pdf
const exportAcademicReportPdf = async (req, res, next) => {
  try {
    const { classId, examId } = req.query;
    const matchConditions = { isDeleted: false };
    let className = 'All Classes';
    let examName = 'All Exams';

    if (classId) {
      matchConditions.classId = new mongoose.Types.ObjectId(classId);
      const clsDoc = await Class.findById(classId).lean();
      if (clsDoc) className = clsDoc.name;
    }
    if (examId) {
      matchConditions.examId = new mongoose.Types.ObjectId(examId);
      const exDoc = await Exam.findById(examId).lean();
      if (exDoc) examName = exDoc.name;
    }

    const summaryAgg = await Result.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          avgPercentage: { $avg: '$percentage' },
          highestPercentage: { $max: '$percentage' },
          passCount: { $sum: { $cond: [{ $gte: ['$percentage', 35] }, 1, 0] } },
          distinctionCount: { $sum: { $cond: [{ $gte: ['$percentage', 75] }, 1, 0] } }
        }
      }
    ]);
    const summary = summaryAgg[0] || {
      totalStudents: 0, avgPercentage: 0, highestPercentage: 0, passCount: 0, distinctionCount: 0
    };
    const passRate = summary.totalStudents > 0
      ? Number(((summary.passCount / summary.totalStudents) * 100).toFixed(1))
      : 0;

    const results = await Result.find(matchConditions)
      .populate({
        path: 'studentId',
        populate: { path: 'userId', select: 'name' },
        select: 'rollNo'
      })
      .populate('classId', 'name')
      .populate('examId', 'name')
      .sort({ percentage: -1 })
      .lean();

    const rows = results.map((r, idx) => ({
      rank: { text: `#${r.rank || idx + 1}`, bold: true, color: '#2563EB' },
      studentName: { text: r.studentId?.userId?.name || 'N/A', bold: true },
      rollNo: r.studentId?.rollNo || 'N/A',
      className: r.classId?.name || 'N/A',
      examName: r.examId?.name || 'N/A',
      score: `${r.marksObtained} / ${r.totalMarks}`,
      percentage: { text: `${r.percentage}%`, bold: true },
      grade: {
        text: r.grade,
        color: r.grade === 'F' ? '#DC2626' : '#059669',
        bold: true
      }
    }));

    const pdfBuffer = await generateStructuredReportPdf({
      title: 'Academic Performance Report',
      subtitle: 'Examination rankings, marks distribution, and pass percentage analysis',
      metaLines: [
        `Class: ${className}`,
        `Exam: ${examName}`,
        `Generated: ${new Date().toLocaleDateString('en-GB')}`
      ],
      kpis: [
        { label: 'Evaluated', value: summary.totalStudents },
        { label: 'Class Average', value: `${Number(summary.avgPercentage || 0).toFixed(1)}%`, color: '#2563EB' },
        { label: 'Highest Score', value: `${Number(summary.highestPercentage || 0).toFixed(1)}%`, color: '#059669' },
        { label: 'Pass Rate', value: `${passRate}%`, color: '#059669' },
        { label: 'Distinctions (>=75%)', value: summary.distinctionCount, color: '#D97706' }
      ],
      columns: [
        { header: 'Rank', key: 'rank', width: 38 },
        { header: 'Student Name', key: 'studentName', width: 115 },
        { header: 'Roll No', key: 'rollNo', width: 60 },
        { header: 'Class', key: 'className', width: 70 },
        { header: 'Examination', key: 'examName', width: 95 },
        { header: 'Marks', key: 'score', width: 60, align: 'right' },
        { header: '%', key: 'percentage', width: 45, align: 'right' },
        { header: 'Grade', key: 'grade', width: 40, align: 'right' }
      ],
      rows
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ASMS_Academic_Report.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAttendanceReport,
  getAttendancePdfReport,
  exportAttendanceReportPdf,
  getFeeReport,
  exportFeeReportPdf,
  getAcademicReport,
  exportAcademicReportPdf
};
