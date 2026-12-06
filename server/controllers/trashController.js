const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Exam = require('../models/Exam');
const Notice = require('../models/Notice');
const Fee = require('../models/Fee');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// @desc    Get all soft-deleted records across all collections
// @route   GET /api/trash
const getTrashItems = async (req, res, next) => {
  try {
    const deletedStudents = await Student.find().onlyDeleted().populate('userId', 'name email');
    const deletedTeachers = await Teacher.find().onlyDeleted().populate('userId', 'name email');
    const deletedClasses = await Class.find().onlyDeleted();
    const deletedSubjects = await Subject.find().onlyDeleted();
    const deletedExams = await Exam.find().onlyDeleted();
    const deletedNotices = await Notice.find().onlyDeleted();
    const deletedFees = await Fee.find().onlyDeleted().populate({
      path: 'studentId',
      populate: { path: 'userId', select: 'name' }
    });

    const formatted = [
      ...deletedStudents.map((s) => ({
        id: s._id,
        module: 'Student',
        name: s.userId?.name || s.rollNo,
        detail: `Roll: ${s.rollNo}`,
        deletedAt: s.deletedAt
      })),
      ...deletedTeachers.map((t) => ({
        id: t._id,
        module: 'Teacher',
        name: t.userId?.name || t.employeeId,
        detail: `Emp ID: ${t.employeeId}`,
        deletedAt: t.deletedAt
      })),
      ...deletedClasses.map((c) => ({
        id: c._id,
        module: 'Class',
        name: c.name,
        detail: `Class record`,
        deletedAt: c.deletedAt
      })),
      ...deletedSubjects.map((s) => ({
        id: s._id,
        module: 'Subject',
        name: s.name,
        detail: `Code: ${s.code}`,
        deletedAt: s.deletedAt
      })),
      ...deletedExams.map((e) => ({
        id: e._id,
        module: 'Exam',
        name: e.name,
        detail: e.term,
        deletedAt: e.deletedAt
      })),
      ...deletedNotices.map((n) => ({
        id: n._id,
        module: 'Notice',
        name: n.title,
        detail: n.category,
        deletedAt: n.deletedAt
      })),
      ...deletedFees.map((f) => ({
        id: f._id,
        module: 'Fee',
        name: `${f.feeType || 'Fee'} - ₹${f.totalAmount?.toLocaleString('en-IN')}`,
        detail: `Student: ${f.studentId?.userId?.name || 'N/A'} (Due: ₹${f.dueAmount?.toLocaleString('en-IN')})`,
        deletedAt: f.deletedAt
      }))
    ];

    formatted.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));

    res.json({ success: true, count: formatted.length, data: formatted });
  } catch (error) {
    next(error);
  }
};

// @desc    Restore an item from Trash
// @route   POST /api/trash/:module/:id/restore
const restoreItem = async (req, res, next) => {
  try {
    const { module, id } = req.params;
    let record = null;

    if (module === 'Student') {
      record = await Student.findById(id).withDeleted();
      if (record) {
        await record.restore();
        await User.findByIdAndUpdate(record.userId, { isDeleted: false, deletedAt: null });
      }
    } else if (module === 'Teacher') {
      record = await Teacher.findById(id).withDeleted();
      if (record) {
        await record.restore();
        await User.findByIdAndUpdate(record.userId, { isDeleted: false, deletedAt: null });
      }
    } else if (module === 'Class') {
      record = await Class.findById(id).withDeleted();
      if (record) await record.restore();
    } else if (module === 'Subject') {
      record = await Subject.findById(id).withDeleted();
      if (record) await record.restore();
    } else if (module === 'Exam') {
      record = await Exam.findById(id).withDeleted();
      if (record) await record.restore();
    } else if (module === 'Notice') {
      record = await Notice.findById(id).withDeleted();
      if (record) await record.restore();
    } else if (module === 'Fee') {
      record = await Fee.findById(id).withDeleted();
      if (record) await record.restore();
    }

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found in Trash' });
    }

    await AuditLog.create({
      action: `RESTORE_${module.toUpperCase()}`,
      entityType: module,
      entityId: id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { restored: true }
    });

    res.json({ success: true, message: `${module} record restored successfully` });
  } catch (error) {
    next(error);
  }
};

// @desc    Permanently delete an item from Trash
// @route   DELETE /api/trash/:module/:id
const permanentDeleteItem = async (req, res, next) => {
  try {
    const { module, id } = req.params;

    if (module === 'Student') {
      const s = await Student.findById(id).withDeleted();
      if (s) {
        await User.findByIdAndDelete(s.userId);
        await Student.findByIdAndDelete(id);
      }
    } else if (module === 'Teacher') {
      const t = await Teacher.findById(id).withDeleted();
      if (t) {
        await User.findByIdAndDelete(t.userId);
        await Teacher.findByIdAndDelete(id);
      }
    } else if (module === 'Class') {
      await Class.findByIdAndDelete(id);
    } else if (module === 'Subject') {
      await Subject.findByIdAndDelete(id);
    } else if (module === 'Exam') {
      await Exam.findByIdAndDelete(id);
    } else if (module === 'Notice') {
      await Notice.findByIdAndDelete(id);
    } else if (module === 'Fee') {
      await Fee.findByIdAndDelete(id);
    }

    await AuditLog.create({
      action: `PERMANENT_DELETE_${module.toUpperCase()}`,
      entityType: module,
      entityId: id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { permanent: true }
    });

    res.json({ success: true, message: `${module} permanently deleted from database` });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTrashItems,
  restoreItem,
  permanentDeleteItem
};
