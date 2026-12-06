const Notice = require('../models/Notice');
const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');

// @desc    Get notices
// @route   GET /api/notices
const getNotices = async (req, res, next) => {
  try {
    const query = {};

    // If student, filter for All or student's class
    if (req.user.role === 'student') {
      const student = await Student.findOne({ userId: req.user._id });
      if (student) {
        query.$or = [
          { targetAudience: 'All' },
          { targetAudience: 'Students' },
          { targetAudience: 'Class Specific', classId: student.classId }
        ];
      }
    }

    const notices = await Notice.find(query)
      .populate('createdBy', 'name avatar')
      .populate('classId', 'name')
      .sort('-publishDate');

    res.json({ success: true, data: notices });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Notice
// @route   POST /api/notices
const createNotice = async (req, res, next) => {
  try {
    const { title, description, targetAudience, classId, category, priority } = req.body;
    const notice = await Notice.create({
      title,
      description,
      targetAudience: targetAudience || 'All',
      classId: classId || null,
      category: category || 'General',
      priority: priority || 'Normal',
      createdBy: req.user._id
    });

    await AuditLog.create({
      action: 'CREATE_NOTICE',
      entityType: 'Notice',
      entityId: notice._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { title, priority }
    });

    const populated = await Notice.findById(notice._id).populate('createdBy', 'name');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Notice
// @route   PUT /api/notices/:id
const updateNotice = async (req, res, next) => {
  try {
    const { title, description, targetAudience, classId, category, priority } = req.body;
    let notice = await Notice.findById(req.params.id);
    if (!notice) return res.status(404).json({ success: false, message: 'Notice not found' });

    if (title) notice.title = title;
    if (description) notice.description = description;
    if (targetAudience) notice.targetAudience = targetAudience;
    notice.classId = classId || null;
    if (category) notice.category = category;
    if (priority) notice.priority = priority;

    await notice.save();

    await AuditLog.create({
      action: 'UPDATE_NOTICE',
      entityType: 'Notice',
      entityId: notice._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { title: notice.title, priority: notice.priority }
    });

    const populated = await Notice.findById(notice._id).populate('createdBy', 'name');
    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete Notice
// @route   DELETE /api/notices/:id
const deleteNotice = async (req, res, next) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) return res.status(404).json({ success: false, message: 'Notice not found' });
    await notice.softDelete(req.user._id);
    res.json({ success: true, message: 'Notice moved to Trash' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotices,
  createNotice,
  updateNotice,
  deleteNotice
};
