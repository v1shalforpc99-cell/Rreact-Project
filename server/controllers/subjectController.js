const Subject = require('../models/Subject');

// @desc    Get all subjects
// @route   GET /api/subjects
const getSubjects = async (req, res, next) => {
  try {
    const { classId } = req.query;
    const query = {};
    if (classId) query.classId = classId;

    const subjects = await Subject.find(query)
      .populate('classId', 'name')
      .populate({ path: 'teacherId', populate: { path: 'userId', select: 'name email' } });

    res.json({ success: true, data: subjects });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Subject
// @route   POST /api/subjects
const createSubject = async (req, res, next) => {
  try {
    const { name, code, classId, teacherId, credits } = req.body;
    const subject = await Subject.create({
      name,
      code,
      classId,
      teacherId: teacherId || null,
      credits: credits || 3
    });

    const populated = await Subject.findById(subject._id)
      .populate('classId', 'name')
      .populate({ path: 'teacherId', populate: { path: 'userId', select: 'name email' } });

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Subject
// @route   PUT /api/subjects/:id
const updateSubject = async (req, res, next) => {
  try {
    const payload = { ...req.body, teacherId: req.body.teacherId || null };
    const updated = await Subject.findByIdAndUpdate(req.params.id, payload, { new: true })
      .populate('classId', 'name')
      .populate({ path: 'teacherId', populate: { path: 'userId', select: 'name email' } });

    if (!updated) return res.status(404).json({ success: false, message: 'Subject not found' });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete Subject
// @route   DELETE /api/subjects/:id
const deleteSubject = async (req, res, next) => {
  try {
    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });
    await subject.softDelete(req.user._id);
    res.json({ success: true, message: 'Subject moved to Trash' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject
};
