const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const Exam = require('../models/Exam');
const Notice = require('../models/Notice');
const Class = require('../models/Class');
const AuditLog = require('../models/AuditLog');
const Timetable = require('../models/Timetable');
const Subject = require('../models/Subject');
const User = require('../models/User');

const formatRelativeTime = (date) => {
  if (!date) return '';
  const now = new Date();
  const diffInSeconds = Math.floor((now - new Date(date)) / 1000);
  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} min${diffInMinutes > 1 ? 's' : ''} ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 30) return `${diffInDays} days ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths} month${diffInMonths > 1 ? 's' : ''} ago`;
};

// @desc    Get Admin Dashboard Stats & Charts (Completely Dynamic)
// @route   GET /api/dashboard/admin
const getAdminDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();

    const startOfCurMonth = new Date(curYear, curMonth, 1, 0, 0, 0, 0);
    const startOfPrevMonth = new Date(curYear, curMonth - 1, 1, 0, 0, 0, 0);
    const endOfPrevMonth = new Date(curYear, curMonth, 0, 23, 59, 59, 999);

    const startOfToday = new Date(curYear, curMonth, now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(curYear, curMonth, now.getDate(), 23, 59, 59, 999);

    const startOfYesterday = new Date(curYear, curMonth, now.getDate() - 1, 0, 0, 0, 0);
    const endOfYesterday = new Date(curYear, curMonth, now.getDate() - 1, 23, 59, 59, 999);

    // ==========================================
    // 1. STATS CARDS & PERCENTAGE METRICS (Top Row)
    // ==========================================

    // Total Active Students & MoM Growth
    const totalStudents = await Student.countDocuments({ status: 'Active', isDeleted: false });
    const curMonthStudents = await Student.countDocuments({
      isDeleted: false,
      $or: [
        { admissionDate: { $gte: startOfCurMonth, $lte: now } },
        { admissionDate: { $exists: false }, createdAt: { $gte: startOfCurMonth, $lte: now } }
      ]
    });
    const prevMonthStudents = await Student.countDocuments({
      isDeleted: false,
      $or: [
        { admissionDate: { $gte: startOfPrevMonth, $lte: endOfPrevMonth } },
        { admissionDate: { $exists: false }, createdAt: { $gte: startOfPrevMonth, $lte: endOfPrevMonth } }
      ]
    });
    const studentGrowth = prevMonthStudents === 0
      ? (curMonthStudents > 0 ? 100 : 0)
      : Math.round(((curMonthStudents - prevMonthStudents) / prevMonthStudents) * 100);

    // Total Teachers & MoM Growth
    const totalTeachers = await Teacher.countDocuments({ isDeleted: false });
    const curMonthTeachers = await Teacher.countDocuments({
      isDeleted: false,
      joiningDate: { $gte: startOfCurMonth, $lte: now }
    });
    const prevMonthTeachers = await Teacher.countDocuments({
      isDeleted: false,
      joiningDate: { $gte: startOfPrevMonth, $lte: endOfPrevMonth }
    });
    const teacherGrowth = prevMonthTeachers === 0
      ? (curMonthTeachers > 0 ? 100 : 0)
      : Math.round(((curMonthTeachers - prevMonthTeachers) / prevMonthTeachers) * 100);

    // Today's Attendance & Difference vs Yesterday
    const presentTodayCount = await Attendance.countDocuments({
      isDeleted: false,
      date: { $gte: startOfToday, $lte: endOfToday },
      status: 'Present'
    });
    const todayAttendance = totalStudents > 0
      ? Number(((presentTodayCount / totalStudents) * 100).toFixed(1))
      : 0;

    const presentYesterdayCount = await Attendance.countDocuments({
      isDeleted: false,
      date: { $gte: startOfYesterday, $lte: endOfYesterday },
      status: 'Present'
    });
    const yesterdayAttendanceRate = totalStudents > 0
      ? Number(((presentYesterdayCount / totalStudents) * 100).toFixed(1))
      : 0;
    const attendanceGrowth = Number((todayAttendance - yesterdayAttendanceRate).toFixed(1));

    // Fee Collection (This Month) & MoM Change
    const curMonthPaymentsAgg = await Fee.aggregate([
      { $match: { isDeleted: false } },
      { $unwind: '$payments' },
      { $match: { 'payments.date': { $gte: startOfCurMonth, $lte: now } } },
      { $group: { _id: null, total: { $sum: '$payments.amount' } } }
    ]);
    const feeCollectionMonth = curMonthPaymentsAgg[0]?.total || 0;

    const prevMonthSamePeriodEnd = new Date(curYear, curMonth - 1, now.getDate(), 23, 59, 59, 999);
    const prevMonthPaymentsAgg = await Fee.aggregate([
      { $match: { isDeleted: false } },
      { $unwind: '$payments' },
      { $match: { 'payments.date': { $gte: startOfPrevMonth, $lte: prevMonthSamePeriodEnd } } },
      { $group: { _id: null, total: { $sum: '$payments.amount' } } }
    ]);
    const prevMonthCollection = prevMonthPaymentsAgg[0]?.total || 0;
    const feeGrowth = prevMonthCollection === 0
      ? (feeCollectionMonth > 0 ? 100 : 0)
      : Math.round(((feeCollectionMonth - prevMonthCollection) / prevMonthCollection) * 100);

    // Pending Dues, Total Collected & Total Expected
    const feeTotalsAgg = await Fee.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          totalExpected: { $sum: '$totalAmount' },
          totalCollected: { $sum: '$paidAmount' },
          totalDue: { $sum: '$dueAmount' }
        }
      }
    ]);
    const totalExpectedFee = feeTotalsAgg[0]?.totalExpected || 0;
    const totalFeeCollected = feeTotalsAgg[0]?.totalCollected || 0;
    const pendingDues = feeTotalsAgg[0]?.totalDue || 0;

    const lastMonthDuesAgg = await Fee.aggregate([
      { $match: { isDeleted: false, createdAt: { $lte: endOfPrevMonth } } },
      {
        $project: {
          totalAmount: 1,
          pastPayments: {
            $filter: {
              input: '$payments',
              as: 'p',
              cond: { $lte: ['$$p.date', endOfPrevMonth] }
            }
          }
        }
      },
      {
        $project: {
          totalAmount: 1,
          paidUpToLastMonth: { $sum: '$pastPayments.amount' }
        }
      },
      {
        $project: {
          dueAtEndOfLastMonth: { $subtract: ['$totalAmount', '$paidUpToLastMonth'] }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$dueAtEndOfLastMonth' }
        }
      }
    ]);
    const lastMonthDues = Math.max(0, lastMonthDuesAgg[0]?.total || 0);
    const duesChange = lastMonthDues === 0
      ? 0
      : Math.round(((pendingDues - lastMonthDues) / lastMonthDues) * 100);

    // ==========================================
    // 2. CHARTS & GRAPHICAL DATA
    // ==========================================

    // Helper: Compute Daily Attendance Trend
    const computeAttendanceTrend = async (daysCount) => {
      const startDate = new Date(now);
      startDate.setDate(startDate.getDate() - (daysCount - 1));
      startDate.setHours(0, 0, 0, 0);

      const records = await Attendance.aggregate([
        {
          $match: {
            isDeleted: false,
            date: { $gte: startDate, $lte: endOfToday }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
            presentCount: {
              $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] }
            },
            totalMarked: { $sum: 1 }
          }
        }
      ]);

      const map = new Map();
      records.forEach(r => map.set(r._id, r));

      const trend = [];
      for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const yyyymmdd = d.toISOString().split('T')[0];
        const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const dayRecord = map.get(yyyymmdd);

        let pct = 0;
        if (dayRecord && totalStudents > 0) {
          pct = Number(((dayRecord.presentCount / totalStudents) * 100).toFixed(1));
        } else if (dayRecord && dayRecord.totalMarked > 0) {
          pct = Number(((dayRecord.presentCount / dayRecord.totalMarked) * 100).toFixed(1));
        }

        trend.push({
          date: label,
          fullDate: yyyymmdd,
          percentage: pct
        });
      }
      return trend;
    };

    const attendanceTrend7 = await computeAttendanceTrend(7);
    const attendanceTrend30 = await computeAttendanceTrend(30);

    // Helper: Compute Weekly Fee Collection
    const computeWeeklyFee = async (year, monthIdx) => {
      const mStart = new Date(year, monthIdx, 1, 0, 0, 0, 0);
      const mEnd = new Date(year, monthIdx + 1, 0, 23, 59, 59, 999);

      const payments = await Fee.aggregate([
        { $match: { isDeleted: false } },
        { $unwind: '$payments' },
        {
          $match: {
            'payments.date': { $gte: mStart, $lte: mEnd }
          }
        },
        {
          $project: {
            amount: '$payments.amount',
            dayOfMonth: { $dayOfMonth: '$payments.date' }
          }
        }
      ]);

      const weeks = [
        { week: 'Week 1', amount: 0, label: '₹0' },
        { week: 'Week 2', amount: 0, label: '₹0' },
        { week: 'Week 3', amount: 0, label: '₹0' },
        { week: 'Week 4', amount: 0, label: '₹0' }
      ];

      payments.forEach(p => {
        const day = p.dayOfMonth;
        let weekIndex = 0;
        if (day <= 7) weekIndex = 0;
        else if (day <= 14) weekIndex = 1;
        else if (day <= 21) weekIndex = 2;
        else weekIndex = 3;
        weeks[weekIndex].amount += p.amount;
      });

      weeks.forEach(w => {
        if (w.amount >= 100000) {
          w.label = `₹${(w.amount / 100000).toFixed(1)}L`;
        } else if (w.amount >= 1000) {
          w.label = `₹${(w.amount / 1000).toFixed(1)}k`;
        } else {
          w.label = `₹${w.amount}`;
        }
      });

      return weeks;
    };

    const feeCollectionThisMonth = await computeWeeklyFee(curYear, curMonth);
    const prevYear = curMonth === 0 ? curYear - 1 : curYear;
    const prevMonthIdx = curMonth === 0 ? 11 : curMonth - 1;
    const feeCollectionLastMonth = await computeWeeklyFee(prevYear, prevMonthIdx);

    // Class-wise Student Distribution
    const classDistributionAgg = await Student.aggregate([
      { $match: { isDeleted: false, status: 'Active' } },
      {
        $group: {
          _id: '$classId',
          students: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'classes',
          localField: '_id',
          foreignField: '_id',
          as: 'classDoc'
        }
      },
      { $unwind: { path: '$classDoc', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ['$classDoc.name', 'General'] },
          students: 1
        }
      },
      { $sort: { students: -1 } }
    ]);

    const palette = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#6366F1', '#14B8A6', '#F97316'];
    const classDistribution = classDistributionAgg.map((item, idx) => ({
      name: item.name,
      students: item.students,
      percentage: totalStudents > 0 ? Number(((item.students / totalStudents) * 100).toFixed(1)) : 0,
      color: palette[idx % palette.length]
    }));

    // ==========================================
    // 3. TABLES & SECTION LISTS
    // ==========================================

    // Recent Activities (5 most recent AuditLog entries)
    const auditLogs = await AuditLog.find({})
      .sort('-createdAt')
      .limit(5);

    const actionMeta = {
      NEW_STUDENT_ADMISSION: { title: 'New student admission', color: 'emerald', type: 'admission' },
      CREATE_STUDENT: { title: 'New student admission', color: 'emerald', type: 'admission' },
      FEE_PAYMENT_RECEIVED: { title: 'Fee payment received', color: 'blue', type: 'fee' },
      RECORD_PAYMENT: { title: 'Fee payment received', color: 'blue', type: 'fee' },
      CREATE_FEE: { title: 'Fee recorded', color: 'blue', type: 'fee' },
      EXAM_RESULT_PUBLISHED: { title: 'Exam result published', color: 'purple', type: 'exam' },
      CREATE_RESULT: { title: 'Exam result published', color: 'purple', type: 'exam' },
      NEW_NOTICE_POSTED: { title: 'New notice posted', color: 'pink', type: 'notice' },
      CREATE_NOTICE: { title: 'New notice posted', color: 'pink', type: 'notice' },
      TEACHER_ADDED: { title: 'Teacher added', color: 'amber', type: 'teacher' },
      CREATE_TEACHER: { title: 'Teacher added', color: 'amber', type: 'teacher' },
      SOFT_DELETE_STUDENT: { title: 'Student moved to trash', color: 'pink', type: 'trash' },
      RESTORE_STUDENT: { title: 'Student restored', color: 'emerald', type: 'admission' }
    };

    const recentActivities = auditLogs.map(log => {
      const meta = actionMeta[log.action] || {
        title: log.action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase()),
        color: 'blue',
        type: 'general'
      };

      let subtitle = '';
      if (log.details) {
        if (typeof log.details === 'string') {
          subtitle = log.details;
        } else if (log.details.name) {
          subtitle = log.details.name + (log.details.class ? ` (${log.details.class})` : '');
        } else if (log.details.student) {
          subtitle = log.details.student + (log.details.amount ? ` - ₹${Number(log.details.amount).toLocaleString('en-IN')}` : '');
        } else if (log.details.title) {
          subtitle = log.details.title;
        } else if (log.details.exam) {
          subtitle = log.details.exam;
        } else {
          subtitle = `By ${log.performedByName || 'Admin'}`;
        }
      } else {
        subtitle = `By ${log.performedByName || 'Admin'}`;
      }

      return {
        id: String(log._id),
        title: meta.title,
        subtitle: subtitle || 'System event',
        time: formatRelativeTime(log.createdAt),
        type: meta.type,
        color: meta.color
      };
    });

    // Upcoming Exams (Top 4 ordered by date >= today)
    const rawExams = await Exam.find({
      isDeleted: false,
      $or: [
        { 'subjects.date': { $gte: startOfToday } },
        { startDate: { $gte: startOfToday } }
      ]
    }).populate('classId', 'name');

    const upcomingExamSlots = [];
    rawExams.forEach(ex => {
      const targetClass = ex.classId?.name || 'Class';
      if (ex.subjects && ex.subjects.length > 0) {
        ex.subjects.forEach(sub => {
          const sDate = new Date(sub.date);
          if (sDate >= startOfToday) {
            upcomingExamSlots.push({
              id: `${ex._id}_${sub._id}`,
              rawDate: sDate,
              subject: sub.subjectName || ex.name || 'Exam',
              class: targetClass,
              date: String(sDate.getDate()).padStart(2, '0'),
              month: sDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
            });
          }
        });
      } else if (ex.startDate && new Date(ex.startDate) >= startOfToday) {
        const sDate = new Date(ex.startDate);
        upcomingExamSlots.push({
          id: String(ex._id),
          rawDate: sDate,
          subject: ex.name,
          class: targetClass,
          date: String(sDate.getDate()).padStart(2, '0'),
          month: sDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
        });
      }
    });

    upcomingExamSlots.sort((a, b) => a.rawDate - b.rawDate);
    const upcomingExams = upcomingExamSlots.slice(0, 4).map(item => {
      const diffDays = Math.ceil((item.rawDate - startOfToday) / 86400000);
      let countdown = `In ${diffDays} days`;
      if (diffDays === 0) countdown = 'Today';
      else if (diffDays === 1) countdown = 'Tomorrow';
      return {
        id: item.id,
        date: item.date,
        month: item.month,
        subject: item.subject,
        class: item.class,
        countdown
      };
    });

    // Recent Students Table (Last 4 recently admitted)
    const recentStudentsDocs = await Student.find({ isDeleted: false })
      .populate('userId', 'name email avatar')
      .populate('classId', 'name')
      .sort('-createdAt')
      .limit(4);

    const recentStudents = recentStudentsDocs.map(s => ({
      _id: s._id,
      name: s.userId?.name || 'Student',
      email: s.userId?.email || '',
      rollNo: s.rollNo,
      className: s.classId?.name || 'Class',
      section: s.section || 'A',
      status: s.status || 'Active',
      photoUrl: s.photoUrl || s.userId?.avatar || ''
    }));

    // Today's Timetable (Filtered by current day of week)
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayDayName = dayNames[now.getDay()];

    const timetables = await Timetable.find({ isDeleted: false }).populate('classId', 'name');
    const todaySlots = [];
    timetables.forEach(tt => {
      if (tt.slots && Array.isArray(tt.slots)) {
        tt.slots.forEach(slot => {
          if (slot.day === todayDayName) {
            todaySlots.push({
              startTime: slot.startTime,
              endTime: slot.endTime,
              time: `${slot.startTime} - ${slot.endTime}`,
              subject: slot.subjectName || 'Subject',
              room: slot.roomNo || 'Room 101'
            });
          }
        });
      }
    });

    const parseTimeToMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (!match) return 0;
      let hours = parseInt(match[1], 10);
      const minutes = parseInt(match[2], 10);
      const period = (match[3] || '').toUpperCase();
      if (period === 'PM' && hours < 12) hours += 12;
      if (period === 'AM' && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };

    todaySlots.sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));
    const slotColors = ['#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#06B6D4'];
    const todayTimetable = todaySlots.slice(0, 6).map((slot, i) => ({
      time: slot.time,
      subject: slot.subject,
      room: slot.room,
      color: slotColors[i % slotColors.length]
    }));

    // Respond with completely dynamic data payload
    res.json({
      success: true,
      stats: {
        totalStudents,
        totalTeachers,
        todayAttendance,
        feeCollectionMonth,
        totalFeeCollected,
        totalExpectedFee,
        pendingDues,
        studentGrowth,
        teacherGrowth,
        attendanceGrowth,
        feeGrowth,
        duesChange
      },
      attendanceTrend: attendanceTrend7,
      attendanceTrendRanges: {
        '7': attendanceTrend7,
        '30': attendanceTrend30
      },
      feeCollection: feeCollectionThisMonth,
      feeCollectionRanges: {
        thisMonth: feeCollectionThisMonth,
        lastMonth: feeCollectionLastMonth
      },
      classDistribution,
      recentActivities,
      upcomingExams,
      recentStudents,
      todayTimetable
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Student Dashboard Stats & Feed (Live Data)
// @route   GET /api/dashboard/student
const getStudentDashboard = async (req, res, next) => {
  try {
    const student = await Student.findOne({ userId: req.user._id }).populate('classId');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const classId = student.classId?._id || student.classId;

    // 1. Live Attendance for this student
    const attendanceRecords = await Attendance.find({ studentId: student._id }).sort('date');
    const totalDays = attendanceRecords.length;
    const present = attendanceRecords.filter((r) => r.status === 'Present').length;
    const absent = attendanceRecords.filter((r) => r.status === 'Absent').length;
    const leave = attendanceRecords.filter((r) => r.status === 'Leave').length;
    const percentage = totalDays > 0 ? Number(((present / totalDays) * 100).toFixed(1)) : 0;
    const isDefaulter = percentage < 75 && totalDays > 0;
    const requiredToReach75 = isDefaulter ? Math.max(1, Math.ceil((0.75 * totalDays - present) / 0.25)) : 0;

    // Build 7-day attendance trend or recent record trend
    const recentRecords = attendanceRecords.slice(-7);
    const attendanceHistory = recentRecords.length > 0
      ? recentRecords.map((r) => ({
          day: new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          pct: r.status === 'Present' ? 100 : r.status === 'Leave' ? 50 : 0
        }))
      : [{ day: 'Current', pct: percentage }];

    // 2. Live Fee Status for this student
    const fees = await Fee.find({ studentId: student._id });
    let totalFee = 0;
    let paidAmount = 0;
    let dueAmount = 0;
    let overdue = 0;

    fees.forEach((f) => {
      totalFee += f.totalAmount || 0;
      paidAmount += f.paidAmount || 0;
      dueAmount += f.dueAmount || 0;
      if (f.status === 'Overdue') {
        overdue += f.dueAmount || 0;
      }
    });

    const paidPercentage = totalFee > 0 ? Math.round((paidAmount / totalFee) * 100) : 0;

    // 3. Live Timetable for student's class & section
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = daysOfWeek[new Date().getDay()];
    const studentSection = student.section || 'A';

    let timetableDoc = await Timetable.findOne({ classId, section: studentSection })
      .populate('slots.subjectId', 'name code')
      .populate({ path: 'slots.teacherId', populate: { path: 'userId', select: 'name' } });

    if (!timetableDoc) {
      timetableDoc = await Timetable.findOne({ classId })
        .populate('slots.subjectId', 'name code')
        .populate({ path: 'slots.teacherId', populate: { path: 'userId', select: 'name' } });
    }

    let todayTimetable = [];
    if (timetableDoc && Array.isArray(timetableDoc.slots)) {
      // Show slots matching today or first available day's schedule
      const daySlots = timetableDoc.slots.filter((s) => s.day === currentDay);
      const activeSlots = daySlots.length > 0 ? daySlots : timetableDoc.slots.slice(0, 4);

      todayTimetable = activeSlots.map((s) => ({
        time: `${s.startTime} - ${s.endTime}`,
        subject: s.subjectId?.name || s.subjectName || 'Lecture Period',
        room: s.roomNo || 'Room 101',
        teacher: s.teacherId?.userId?.name || s.teacherName || 'Faculty',
        icon: 'book',
        color: 'blue'
      }));
    }

    // 4. Live Upcoming Exams for student's class
    const upcomingExamsList = await Exam.find({ classId })
      .sort('startDate')
      .limit(3);

    const upcomingExams = upcomingExamsList.map((e) => {
      const d = new Date(e.startDate);
      const diffDays = Math.ceil((d - new Date()) / (1000 * 60 * 60 * 24));
      return {
        date: d.getDate().toString().padStart(2, '0'),
        month: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
        title: `${e.name} (${student.classId?.name || 'Class'})`,
        time: '10:00 AM - 01:00 PM',
        countdown: diffDays > 0 ? `In ${diffDays} days` : 'Ongoing / Soon'
      };
    });

    // 5. Live Notices for Students
    const noticesList = await Notice.find({
      $or: [
        { targetAudience: 'All' },
        { targetAudience: 'Students' },
        { targetAudience: 'Class Specific', classId }
      ]
    })
      .sort('-publishDate')
      .limit(4);

    const notices = noticesList.map((n) => ({
      id: n._id.toString(),
      title: n.title,
      desc: n.description,
      time: formatRelativeTime(n.publishDate || n.createdAt),
      color: n.priority === 'Urgent' ? '#EF4444' : n.priority === 'Important' ? '#F59E0B' : '#10B981',
      priority: n.priority,
      category: n.category
    }));

    // 6. Live Enrolled Subjects
    const subjectsList = await Subject.find({ classId });
    const subjects = subjectsList.map((sub, idx) => {
      const colors = ['rose', 'purple', 'emerald', 'amber', 'blue', 'indigo'];
      return {
        code: sub.code,
        name: sub.name,
        teacher: 'Assigned Faculty',
        attendance: `${percentage}%`,
        status: percentage >= 75 ? 'On Track' : 'At Risk',
        color: colors[idx % colors.length]
      };
    });

    res.json({
      success: true,
      stats: {
        attendance: percentage,
        attendanceGrowth: 0,
        feeDue: dueAmount,
        feeChange: 0,
        upcomingExamsCount: upcomingExams.length,
        unreadNoticesCount: notices.length,
        isDefaulter,
        requiredToReach75
      },
      attendance: {
        percentage,
        present,
        absent,
        leave,
        totalDays,
        trend: attendanceHistory,
        isDefaulter,
        requiredToReach75
      },
      feeStatus: {
        paidPercentage,
        totalFee,
        paidAmount,
        dueAmount,
        overdue
      },
      todayTimetable,
      upcomingExams,
      notices,
      subjects
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getStudentDashboard
};
