const Timetable = require('../models/Timetable');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Teacher = require('../models/Teacher');
const AuditLog = require('../models/AuditLog');

const populateTimetableQuery = (query) =>
  query
    .populate('classId', 'name sections')
    .populate('slots.subjectId', 'name code')
    .populate({
      path: 'slots.teacherId',
      populate: { path: 'userId', select: 'name email' }
    });

// @desc    Get timetable by classId/section or logged-in student's course & section
// @route   GET /api/timetable
const getTimetable = async (req, res, next) => {
  try {
    let { classId, section } = req.query;
    let studentMeta = null;

    if (req.user.role === 'student') {
      const student = await Student.findOne({ userId: req.user._id }).populate('classId', 'name');
      if (!student) {
        return res.json({ success: true, data: [], studentMeta: null });
      }
      classId = student.classId?._id || student.classId;
      const studentSection = student.section || 'A';
      studentMeta = {
        className: student.classId?.name || 'Enrolled Course',
        section: studentSection
      };

      // First try exact class + section match
      let schedules = await populateTimetableQuery(
        Timetable.find({ classId, section: studentSection })
      );

      // Fallback to class-level timetable if section-specific doesn't exist
      if (schedules.length === 0) {
        schedules = await populateTimetableQuery(Timetable.find({ classId }));
      }

      return res.json({ success: true, data: schedules, studentMeta });
    }

    const query = {};
    if (classId) query.classId = classId;
    if (section) query.section = section;

    const schedules = await populateTimetableQuery(Timetable.find(query));

    res.json({ success: true, data: schedules });
  } catch (error) {
    next(error);
  }
};

// @desc    Save/Update Timetable for a class & section
// @route   POST /api/timetable
const saveTimetable = async (req, res, next) => {
  try {
    const { classId, section = 'A', slots } = req.body;

    if (!classId || !Array.isArray(slots)) {
      return res.status(400).json({
        success: false,
        message: 'Class ID and valid slots array are required'
      });
    }

    // Enrich subjectName and teacherName from DB so display is always consistent
    const subjectIds = slots.map((s) => s.subjectId).filter(Boolean);
    const teacherIds = slots.map((s) => s.teacherId).filter(Boolean);

    const [subjects, teachers] = await Promise.all([
      subjectIds.length ? Subject.find({ _id: { $in: subjectIds } }).lean() : [],
      teacherIds.length
        ? Teacher.find({ _id: { $in: teacherIds } }).populate('userId', 'name').lean()
        : []
    ]);

    const subjectMap = new Map(subjects.map((s) => [s._id.toString(), s]));
    const teacherMap = new Map(teachers.map((t) => [t._id.toString(), t]));

    const enrichedSlots = slots.map((slot) => {
      const sub = slot.subjectId ? subjectMap.get(slot.subjectId.toString()) : null;
      const tch = slot.teacherId ? teacherMap.get(slot.teacherId.toString()) : null;
      return {
        ...slot,
        subjectName: sub ? `${sub.name} (${sub.code})` : slot.subjectName || 'Subject',
        teacherId: slot.teacherId || null,
        teacherName: tch?.userId?.name || slot.teacherName || 'Assigned Faculty',
        roomNo: slot.roomNo || 'Room 101'
      };
    });

    let timetable = await Timetable.findOne({ classId, section });
    if (timetable) {
      timetable.slots = enrichedSlots;
      await timetable.save();
    } else {
      timetable = await Timetable.create({
        classId,
        section,
        slots: enrichedSlots
      });
    }

    try {
      await AuditLog.create({
        action: 'SAVE_TIMETABLE',
        entityType: 'Timetable',
        entityId: timetable._id,
        performedBy: req.user._id,
        performedByName: req.user.name,
        details: { classId, section, slotCount: enrichedSlots.length }
      });
    } catch (auditErr) {
      console.error('AuditLog error:', auditErr.message);
    }

    const populated = await populateTimetableQuery(Timetable.findById(timetable._id));

    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete Timetable for a class & section
// @route   DELETE /api/timetable/:id
const deleteTimetable = async (req, res, next) => {
  try {
    const timetable = await Timetable.findById(req.params.id);
    if (!timetable) {
      return res.status(404).json({ success: false, message: 'Timetable not found' });
    }

    await timetable.softDelete(req.user._id);

    try {
      await AuditLog.create({
        action: 'DELETE_TIMETABLE',
        entityType: 'Timetable',
        entityId: timetable._id,
        performedBy: req.user._id,
        performedByName: req.user.name,
        details: { classId: timetable.classId, section: timetable.section }
      });
    } catch (auditErr) {
      console.error('AuditLog error:', auditErr.message);
    }

    res.json({ success: true, message: 'Timetable deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTimetable,
  saveTimetable,
  deleteTimetable
};
