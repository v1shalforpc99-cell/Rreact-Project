const Student = require('../models/Student');
const User = require('../models/User');
const Class = require('../models/Class');
const Fee = require('../models/Fee');
const AuditLog = require('../models/AuditLog');
const { exportStudentsExcel, generateStudentImportTemplate, parseStudentsExcel } = require('../utils/excelGenerator');
const { generateStudentIdCard } = require('../utils/pdfGenerator');
const qrcode = require('qrcode');

// @desc    Get all students with search, filter, pagination
// @route   GET /api/students
const getStudents = async (req, res, next) => {
  try {
    const {
      search,
      classId,
      status,
      page = 1,
      limit = 10,
      sort = '-createdAt'
    } = req.query;

    const query = {};

    if (classId) {
      query.classId = classId;
    }

    if (status) {
      query.status = status;
    }

    // Advanced search: name, rollNo, contact
    if (search) {
      const userMatches = await User.find({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');

      const userIds = userMatches.map((u) => u._id);

      query.$or = [
        { rollNo: { $regex: search, $options: 'i' } },
        { userId: { $in: userIds } },
        { 'contact.phone': { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const totalRecords = await Student.countDocuments(query);
    const totalPages = Math.ceil(totalRecords / limitNum);

    const students = await Student.find(query)
      .populate('userId', 'name email avatar phone')
      .populate('classId', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      data: students,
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

// @desc    Get student by ID
// @route   GET /api/students/:id
const getStudentById = async (req, res, next) => {
  try {
    // If the requesting user is admin, include plainPassword for credential management
    let query = Student.findById(req.params.id)
      .populate('userId', 'name email avatar phone')
      .populate('classId');

    if (req.user && req.user.role === 'admin') {
      query = query.select('+plainPassword');
    }

    const student = await query;

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({ success: true, data: student });
  } catch (error) {
    next(error);
  }
};

// @desc    Create Student
// @route   POST /api/students
const createStudent = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password = 'password123',
      rollNo,
      classId,
      section = 'A',
      gender = 'Male',
      dob,
      phone,
      address,
      guardianName,
      guardianPhone,
      guardianRelation
    } = req.body;

    // Validate email and password are provided
    if (!email) {
      return res.status(400).json({ success: false, message: 'Student email is required for account creation' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    // Check existing email or rollNo
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email is already registered' });
    }

    const existingRoll = await Student.findOne({ rollNo });
    if (existingRoll) {
      return res.status(400).json({ success: false, message: 'Roll number already exists' });
    }

    // 1. Create User (password is hashed by the User model pre-save hook)
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'student',
      phone,
      avatar: req.body.avatar || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150'
    });

    // 2. Create Student with plainPassword stored for admin viewing
    const student = await Student.create({
      userId: user._id,
      rollNo,
      classId,
      section,
      gender,
      dob: dob || new Date('2004-05-15'),
      contact: {
        phone,
        address
      },
      guardianInfo: {
        name: guardianName,
        phone: guardianPhone,
        relation: guardianRelation || 'Parent'
      },
      photoUrl: user.avatar,
      plainPassword: password  // Store raw password for admin credential management
    });

    // 3. Auto-assign Course / Semester Fee based on Class courseFee
    const classDoc = await Class.findById(classId);
    const courseFeeAmount = classDoc?.courseFee || 30000;
    await Fee.create({
      studentId: student._id,
      classId,
      feeType: 'Semester Fee',
      term: 'Current Semester',
      totalAmount: courseFeeAmount,
      paidAmount: 0,
      dueAmount: courseFeeAmount,
      dueDate: new Date(Date.now() + 30 * 86400000),
      status: 'Due'
    });

    await AuditLog.create({
      action: 'ADD_STUDENT',
      entityType: 'Student',
      entityId: student._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { rollNo, name, classId }
    });

    const populatedStudent = await Student.findById(student._id)
      .populate('userId', 'name email avatar phone')
      .populate('classId', 'name');

    res.status(201).json({ success: true, data: populatedStudent });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Student
// @route   PUT /api/students/:id
const updateStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id).select('+plainPassword');
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Role-based security: Students can only update their own contact details
    if (req.user.role === 'student') {
      if (student.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You are only authorized to update your own contact details.' });
      }
      const { phone, address, guardianName, guardianPhone, guardianRelation } = req.body;
      if (phone) student.contact.phone = phone;
      if (address) student.contact.address = address;
      if (guardianName) student.guardianInfo.name = guardianName;
      if (guardianPhone) student.guardianInfo.phone = guardianPhone;
      if (guardianRelation) student.guardianInfo.relation = guardianRelation;
      await student.save();
      if (phone) await User.findByIdAndUpdate(student.userId, { phone });

      const updatedStudent = await Student.findById(student._id)
        .populate('userId', 'name email avatar phone')
        .populate('classId', 'name');
      return res.json({ success: true, data: updatedStudent });
    }

    const {
      name,
      email,
      password,
      rollNo,
      classId,
      section,
      gender,
      status,
      phone,
      address,
      guardianName,
      guardianPhone,
      guardianRelation
    } = req.body;

    // Update student fields
    if (rollNo) student.rollNo = rollNo;
    if (classId) student.classId = classId;
    if (section) student.section = section;
    if (gender) student.gender = gender;
    if (status) student.status = status;
    if (phone) student.contact.phone = phone;
    if (address) student.contact.address = address;
    if (guardianName) student.guardianInfo.name = guardianName;
    if (guardianPhone) student.guardianInfo.phone = guardianPhone;
    if (guardianRelation) student.guardianInfo.relation = guardianRelation;

    // Handle password change by admin
    if (password && password.length >= 6) {
      student.plainPassword = password;
      // Update the User model's password (will be hashed by pre-save hook)
      const user = await User.findById(student.userId).select('+password');
      if (user) {
        user.password = password;
        await user.save();
      }
    }

    await student.save();

    // Update linked user if name, email, or phone changed
    const userUpdate = {};
    if (name) userUpdate.name = name;
    if (email) userUpdate.email = email.toLowerCase();
    if (phone) userUpdate.phone = phone;

    if (Object.keys(userUpdate).length > 0) {
      // Check if new email is already taken by another user
      if (email) {
        const existingEmail = await User.findOne({ email: email.toLowerCase(), _id: { $ne: student.userId } });
        if (existingEmail) {
          return res.status(400).json({ success: false, message: 'Email is already in use by another account' });
        }
      }
      await User.findByIdAndUpdate(student.userId, userUpdate);
    }

    await AuditLog.create({
      action: 'UPDATE_STUDENT',
      entityType: 'Student',
      entityId: student._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { rollNo: student.rollNo, name, passwordChanged: !!password }
    });

    const updated = await Student.findById(student._id)
      .populate('userId', 'name email avatar phone')
      .populate('classId', 'name');

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// @desc    Soft Delete Student
// @route   DELETE /api/students/:id
const deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    await student.softDelete(req.user._id);

    // Also soft-delete linked user
    const user = await User.findById(student.userId);
    if (user) await user.softDelete(req.user._id);

    await AuditLog.create({
      action: 'SOFT_DELETE_STUDENT',
      entityType: 'Student',
      entityId: student._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { rollNo: student.rollNo }
    });

    res.json({ success: true, message: 'Student moved to Trash successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Export Students as Excel
// @route   GET /api/students/export/excel
const exportExcel = async (req, res, next) => {
  try {
    const students = await Student.find({})
      .populate('userId', 'name email phone')
      .populate('classId', 'name');

    const buffer = await exportStudentsExcel(students);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename=Students_Master_Report.xlsx');
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Download Sample Excel Template for Bulk Admission (Feature 2)
// @route   GET /api/students/import/template
const downloadImportTemplate = async (req, res, next) => {
  try {
    const buffer = await generateStudentImportTemplate();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=Student_Admission_Template.xlsx');
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk Import Students from Excel (Feature 2)
// @route   POST /api/students/import/excel
const importStudentsExcel = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'Please upload a valid Excel (.xlsx) file' });
    }

    const rows = await parseStudentsExcel(req.file.buffer);
    if (!rows || rows.length === 0) {
      return res.status(400).json({ success: false, message: 'The uploaded file contains no student data rows.' });
    }

    const classes = await Class.find({});
    const classMap = new Map();
    classes.forEach((c) => {
      classMap.set(c.name.trim().toLowerCase(), c._id);
    });

    const results = {
      total: rows.length,
      imported: 0,
      failed: 0,
      errors: []
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        // Check existing email
        const existingEmail = await User.findOne({ email: row.email });
        if (existingEmail) {
          results.failed++;
          results.errors.push(`Row ${i + 2} (${row.name}): Email '${row.email}' already exists.`);
          continue;
        }

        // Check existing rollNo
        const existingRoll = await Student.findOne({ rollNo: row.rollNo });
        if (existingRoll) {
          results.failed++;
          results.errors.push(`Row ${i + 2} (${row.name}): Roll Number '${row.rollNo}' already exists.`);
          continue;
        }

        // Match Class or use default
        let classId = classMap.get(row.className.trim().toLowerCase());
        if (!classId) {
          if (classes.length > 0) {
            classId = classes[0]._id;
          } else {
            const newClass = await Class.create({ name: row.className });
            classMap.set(row.className.trim().toLowerCase(), newClass._id);
            classId = newClass._id;
          }
        }

        // Create User
        const user = await User.create({
          name: row.name,
          email: row.email,
          password: row.password || 'password123',
          role: 'student',
          phone: row.phone || ''
        });

        // Create Student
        const importedStudent = await Student.create({
          userId: user._id,
          rollNo: row.rollNo,
          classId,
          section: row.section || 'A',
          gender: row.gender || 'Male',
          contact: { phone: row.phone || '' },
          guardianInfo: { name: row.guardianName || '', phone: row.guardianPhone || '' },
          plainPassword: row.password || 'password123'
        });

        // Auto-assign Course Fee
        const classDoc = await Class.findById(classId);
        const courseFeeAmount = classDoc?.courseFee || 30000;
        await Fee.create({
          studentId: importedStudent._id,
          classId,
          feeType: 'Semester Fee',
          term: 'Current Semester',
          totalAmount: courseFeeAmount,
          paidAmount: 0,
          dueAmount: courseFeeAmount,
          dueDate: new Date(Date.now() + 30 * 86400000),
          status: 'Due'
        });

        results.imported++;
      } catch (rowErr) {
        results.failed++;
        results.errors.push(`Row ${i + 2} (${row.name}): ${rowErr.message}`);
      }
    }

    await AuditLog.create({
      action: 'BULK_IMPORT_STUDENTS',
      entityType: 'Student',
      entityId: req.user._id,
      performedBy: req.user._id,
      performedByName: req.user.name,
      details: { imported: results.imported, failed: results.failed }
    });

    res.json({
      success: true,
      message: `Bulk import completed: ${results.imported} imported, ${results.failed} skipped/failed.`,
      data: results
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download Official Student Digital ID Card with Scannable QR Code (Feature 3)
// @route   GET /api/students/:id/id-card
const downloadIdCard = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('userId', 'name email phone avatar')
      .populate('classId', 'name');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Role check: Admin, Teacher or student themself
    if (req.user.role === 'student' && student.userId?._id?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized to download this ID card' });
    }

    // Generate scannable QR Code payload
    const qrPayload = `ASMS ACADEMY OFFICIAL ID CARD\nName: ${student.userId?.name || 'Student'}\nRoll No: ${student.rollNo}\nCourse: ${student.classId?.name || 'Class'}\nStatus: Active\nVerified at: ${new Date().toISOString()}`;
    const qrDataUrl = await qrcode.toDataURL(qrPayload, { margin: 1, width: 200 });

    const pdfBuffer = await generateStudentIdCard(student, student.userId, student.classId, qrDataUrl);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=ID_Card_${student.rollNo.replace(/[\/\\]/g, '_')}.pdf`
    );
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  exportExcel,
  downloadImportTemplate,
  importStudentsExcel,
  downloadIdCard
};
