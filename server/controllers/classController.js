const Class = require('../models/Class');
const Student = require('../models/Student');

// @desc    Get all classes with student count
// @route   GET /api/classes
const getClasses = async (req, res, next) => {
  try {
    const classes = await Class.find().populate('classTeacherId');

    // Attach student count to each class
    const classesWithCount = await Promise.all(
      classes.map(async (c) => {
        const studentCount = await Student.countDocuments({ classId: c._id });
        return {
          ...c.toObject(),
          studentCount
        };
      })
    );

    res.json({ success: true, data: classesWithCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Class
// @route   POST /api/classes
const createClass = async (req, res, next) => {
  try {
    const { name, sections, classTeacherId, description } = req.body;
    const newClass = await Class.create({
      name,
      sections: sections || [{ name: 'A', capacity: 60 }],
      classTeacherId: classTeacherId || null,
      description: description || ''
    });

    res.status(201).json({ success: true, data: newClass });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Class
// @route   PUT /api/classes/:id
const updateClass = async (req, res, next) => {
  try {
    const updated = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft Delete Class
// @route   DELETE /api/classes/:id
const deleteClass = async (req, res, next) => {
  try {
    const cls = await Class.findById(req.params.id);
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    await cls.softDelete(req.user._id);
    res.json({ success: true, message: 'Class moved to Trash' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getClasses,
  createClass,
  updateClass,
  deleteClass
};
