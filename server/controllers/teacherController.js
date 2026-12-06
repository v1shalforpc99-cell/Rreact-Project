const Teacher = require('../models/Teacher');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

// @desc    Get all teachers
// @route   GET /api/teachers
const getTeachers = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      const userMatches = await User.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');

      const userIds = userMatches.map((u) => u._id);

      query.$or = [
        { employeeId: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } },
        { userId: { $in: userIds } }
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const totalRecords = await Teacher.countDocuments(query);
    const totalPages = Math.ceil(totalRecords / limitNum);

    const teachers = await Teacher.find(query)
      .populate('userId', 'name email avatar phone')
      .populate('assignedClasses', 'name')
      .populate('subjectIds', 'name code')
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      data: teachers,
      pagination: {
        totalRecords,
        totalPages,
        currentPage: pageNum,
        limit: limitNum
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Teacher
// @route   POST /api/teachers
const createTeacher = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password = 'password123',
      employeeId,
      specialization,
      assignedClasses = [],
      subjectIds = [],
      phone,
      qualification
    } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email is already registered' });
    }

    const existingEmp = await Teacher.findOne({ employeeId });
    if (existingEmp) {
      return res.status(400).json({ success: false, message: 'Employee ID already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'teacher',
      phone,
      avatar: req.body.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
    });

    const teacher = await Teacher.create({
      userId: user._id,
      employeeId,
      specialization,
      assignedClasses,
      subjectIds,
      phone,
      qualification
    });

    await AuditLog.create({
      action: 'ADD_TEACHER',
      entityType: 'Teacher',
      entityId: teacher._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { employeeId, name, specialization }
    });

    const populated = await Teacher.findById(teacher._id)
      .populate('userId', 'name email avatar phone')
      .populate('assignedClasses', 'name')
      .populate('subjectIds', 'name code');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Teacher
// @route   PUT /api/teachers/:id
const updateTeacher = async (req, res, next) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    const {
      name,
      email,
      employeeId,
      specialization,
      assignedClasses,
      subjectIds,
      phone,
      qualification
    } = req.body;

    if (employeeId) teacher.employeeId = employeeId;
    if (specialization) teacher.specialization = specialization;
    if (assignedClasses) teacher.assignedClasses = assignedClasses;
    if (subjectIds) teacher.subjectIds = subjectIds;
    if (phone) teacher.phone = phone;
    if (qualification) teacher.qualification = qualification;

    await teacher.save();

    if (name || email) {
      await User.findByIdAndUpdate(teacher.userId, {
        ...(name && { name }),
        ...(email && { email }),
        ...(phone && { phone })
      });
    }

    const updated = await Teacher.findById(teacher._id)
      .populate('userId', 'name email avatar phone')
      .populate('assignedClasses', 'name')
      .populate('subjectIds', 'name code');

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft Delete Teacher
// @route   DELETE /api/teachers/:id
const deleteTeacher = async (req, res, next) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    await teacher.softDelete(req.user._id);
    await User.findByIdAndUpdate(teacher.userId, { isDeleted: true, deletedAt: new Date() });

    await AuditLog.create({
      action: 'SOFT_DELETE_TEACHER',
      entityType: 'Teacher',
      entityId: teacher._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { employeeId: teacher.employeeId }
    });

    res.json({ success: true, message: 'Teacher moved to Trash successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher
};
