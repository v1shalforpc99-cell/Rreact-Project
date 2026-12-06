const mongoose = require('mongoose');
const User = require('../models/User');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Class = require('../models/Class');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const Exam = require('../models/Exam');
const Result = require('../models/Result');
const Timetable = require('../models/Timetable');
const Notice = require('../models/Notice');
const AuditLog = require('../models/AuditLog');

const seedData = async () => {
  try {
    console.log('[Seeder] Resetting database collections...');
    await User.deleteMany({});
    await Student.deleteMany({});
    await Teacher.deleteMany({});
    await Class.deleteMany({});
    await Subject.deleteMany({});
    await Attendance.deleteMany({});
    await Fee.deleteMany({});
    await Exam.deleteMany({});
    await Result.deleteMany({});
    await Timetable.deleteMany({});
    await Notice.deleteMany({});
    await AuditLog.deleteMany({});

    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth();

    console.log('[Seeder] Creating Users...');
    // 1. Admin User
    const adminUser = await User.create({
      name: 'John Dominos',
      email: 'john@asms.com',
      password: 'password123',
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      phone: '+91 9876543210'
    });

    // 2. Student User (Rahul Sharma)
    const rahulUser = await User.create({
      name: 'Rahul Sharma',
      email: 'rahul@asms.com',
      password: 'password123',
      role: 'student',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
      phone: '+91 9812345678'
    });

    // 3. Teachers Users
    const teacherUsersData = [
      { name: 'Dr. Rajesh Khanna', email: 'rajesh@asms.com', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', phone: '+91 9711223344' },
      { name: 'Prof. Neha Verma', email: 'neha@asms.com', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', phone: '+91 9722334455' },
      { name: 'Dr. Ankit Singh', email: 'ankit@asms.com', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', phone: '+91 9733445566' },
      { name: 'Prof. Priya Singh', email: 'priyasingh@asms.com', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150', phone: '+91 9744556677' },
      { name: 'Dr. Vikram Malhotra', email: 'vikram@asms.com', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150', phone: '+91 9755667788' },
      { name: 'Prof. Meenakshi Sundaram', email: 'meenakshi@asms.com', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', phone: '+91 9766778899' }
    ];

    const teacherUsers = [];
    for (const t of teacherUsersData) {
      const u = await User.create({
        name: t.name,
        email: t.email,
        password: 'password123',
        role: 'teacher',
        avatar: t.avatar,
        phone: t.phone
      });
      teacherUsers.push(u);
    }

    console.log('[Seeder] Creating Classes...');
    const classBca3 = await Class.create({
      name: 'BCA 3rd Sem',
      sections: [{ name: 'A', capacity: 60 }, { name: 'B', capacity: 60 }],
      description: 'Bachelor of Computer Applications Semester 3'
    });

    const classBca5 = await Class.create({
      name: 'BCA 5th Sem',
      sections: [{ name: 'A', capacity: 60 }, { name: 'B', capacity: 60 }]
    });

    const classBca1 = await Class.create({
      name: 'BCA 1st Sem',
      sections: [{ name: 'A', capacity: 60 }, { name: 'B', capacity: 60 }]
    });

    const class10 = await Class.create({
      name: 'Class 10',
      sections: [{ name: 'A', capacity: 45 }, { name: 'B', capacity: 45 }]
    });

    const class9 = await Class.create({
      name: 'Class 9',
      sections: [{ name: 'A', capacity: 45 }, { name: 'B', capacity: 45 }]
    });

    const class8 = await Class.create({
      name: 'Class 8',
      sections: [{ name: 'A', capacity: 40 }, { name: 'B', capacity: 40 }]
    });

    console.log('[Seeder] Creating Subjects...');
    const subMath = await Subject.create({
      name: 'Mathematics',
      code: 'BCA301',
      classId: classBca3._id,
      credits: 4
    });

    const subCs = await Subject.create({
      name: 'Computer Science',
      code: 'BCA302',
      classId: classBca3._id,
      credits: 4
    });

    const subEng = await Subject.create({
      name: 'English',
      code: 'BCA303',
      classId: classBca3._id,
      credits: 3
    });

    const subDb = await Subject.create({
      name: 'Database Management',
      code: 'BCA304',
      classId: classBca3._id,
      credits: 4
    });

    console.log('[Seeder] Creating Teachers...');
    await Teacher.create({
      userId: teacherUsers[0]._id,
      employeeId: 'TCH-001',
      specialization: 'Discrete Mathematics & Calculus',
      assignedClasses: [classBca3._id],
      subjectIds: [subMath._id],
      joiningDate: new Date(curYear, curMonth - 3, 10),
      phone: teacherUsers[0].phone
    });

    await Teacher.create({
      userId: teacherUsers[1]._id,
      employeeId: 'TCH-002',
      specialization: 'Data Structures & Algorithms',
      assignedClasses: [classBca3._id],
      subjectIds: [subCs._id],
      joiningDate: new Date(curYear, curMonth - 2, 15),
      phone: teacherUsers[1].phone
    });

    await Teacher.create({
      userId: teacherUsers[2]._id,
      employeeId: 'TCH-003',
      specialization: 'Technical Communication & Literature',
      assignedClasses: [classBca3._id],
      subjectIds: [subEng._id],
      joiningDate: new Date(curYear, curMonth - 1, 5),
      phone: teacherUsers[2].phone
    });

    await Teacher.create({
      userId: teacherUsers[3]._id,
      employeeId: 'TCH-004',
      specialization: 'RDBMS, SQL & Data Warehousing',
      assignedClasses: [classBca3._id],
      subjectIds: [subDb._id],
      joiningDate: new Date(curYear, curMonth, 2),
      phone: teacherUsers[3].phone
    });

    await Teacher.create({
      userId: teacherUsers[4]._id,
      employeeId: 'TCH-005',
      specialization: 'Physics & Applied Mechanics',
      assignedClasses: [class10._id],
      subjectIds: [subMath._id],
      joiningDate: new Date(curYear, curMonth - 1, 20),
      phone: teacherUsers[4].phone
    });

    await Teacher.create({
      userId: teacherUsers[5]._id,
      employeeId: 'TCH-006',
      specialization: 'Information Systems',
      assignedClasses: [classBca5._id],
      subjectIds: [subCs._id],
      joiningDate: new Date(curYear, curMonth, 4),
      phone: teacherUsers[5].phone
    });

    console.log('[Seeder] Creating Student Accounts and Profiles...');
    const studentSeedList = [
      { name: 'Rahul Sharma', email: 'rahul@asms.com', userRef: rahulUser, rollNo: 'BCA/2024/001', classId: classBca3._id, section: 'A', gender: 'Male', daysAgo: 45, photo: rahulUser.avatar },
      { name: 'Aarav Patel', email: 'aarav@asms.com', rollNo: 'BCA/2024/002', classId: classBca3._id, section: 'A', gender: 'Male', daysAgo: 40, photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150' },
      { name: 'Sneha Verma', email: 'sneha@asms.com', rollNo: 'BCA/2024/003', classId: classBca3._id, section: 'A', gender: 'Female', daysAgo: 35, photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150' },
      { name: 'Rohit Kumar', email: 'rohit@asms.com', rollNo: 'BCA/2024/004', classId: classBca1._id, section: 'B', gender: 'Male', daysAgo: 25, photo: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150' },
      { name: 'Priya Singh', email: 'priya@asms.com', rollNo: 'BCA/2024/005', classId: classBca1._id, section: 'B', gender: 'Female', daysAgo: 20, photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150' },
      { name: 'Aditya Sharma', email: 'aditya@asms.com', rollNo: 'BCA/2024/006', classId: classBca5._id, section: 'A', gender: 'Male', daysAgo: 15, photo: 'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=150' },
      { name: 'Ananya Deshmukh', email: 'ananya@asms.com', rollNo: 'BCA/2024/007', classId: classBca5._id, section: 'B', gender: 'Female', daysAgo: 12, photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
      { name: 'Kunal Kapoor', email: 'kunal@asms.com', rollNo: 'CLS/2024/101', classId: class10._id, section: 'A', gender: 'Male', daysAgo: 8, photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' },
      { name: 'Riya Sen', email: 'riya@asms.com', rollNo: 'CLS/2024/102', classId: class10._id, section: 'B', gender: 'Female', daysAgo: 5, photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150' },
      { name: 'Tanmay Bhatt', email: 'tanmay@asms.com', rollNo: 'CLS/2024/201', classId: class9._id, section: 'A', gender: 'Male', daysAgo: 3, photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150' },
      { name: 'Megha Roy', email: 'megha@asms.com', rollNo: 'CLS/2024/202', classId: class8._id, section: 'A', gender: 'Female', daysAgo: 1, photo: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150' }
    ];

    const createdStudents = [];
    for (const item of studentSeedList) {
      let u = item.userRef;
      if (!u) {
        u = await User.create({
          name: item.name,
          email: item.email,
          password: 'password123',
          role: 'student',
          avatar: item.photo,
          phone: '+91 9800112233'
        });
      }

      const admissionDate = new Date(Date.now() - item.daysAgo * 86400000);
      const student = await Student.create({
        userId: u._id,
        rollNo: item.rollNo,
        classId: item.classId,
        section: item.section,
        gender: item.gender,
        admissionDate,
        createdAt: admissionDate,
        status: 'Active',
        photoUrl: item.photo,
        plainPassword: 'password123',
        contact: {
          phone: '+91 9812345678',
          address: '221B Baker St, Tech City'
        }
      });
      createdStudents.push(student);
    }

    const rahulStudent = createdStudents[0];

    console.log('[Seeder] Creating comprehensive daily attendance across past 35 days...');
    const attendanceRecords = [];
    for (let dayOffset = 34; dayOffset >= 0; dayOffset--) {
      const attDate = new Date();
      attDate.setDate(now.getDate() - dayOffset);
      attDate.setHours(9, 0, 0, 0);

      // We record attendance for active students
      createdStudents.forEach((st, sIndex) => {
        let status = 'Present';
        // Give a few predictable absences
        if ((dayOffset + sIndex) % 9 === 0) {
          status = 'Absent';
        } else if ((dayOffset + sIndex) % 17 === 0) {
          status = 'Leave';
        }

        attendanceRecords.push({
          studentId: st._id,
          classId: st.classId,
          date: attDate,
          status,
          markedBy: adminUser._id
        });
      });
    }

    await Attendance.insertMany(attendanceRecords);

    console.log('[Seeder] Creating Fee structures and payments for current & previous month...');
    // Create multiple fee records across students
    // 1. Rahul - Partial fee with recent payments
    await Fee.create({
      studentId: rahulStudent._id,
      classId: classBca3._id,
      feeType: 'Semester Fee',
      term: 'Semester 3 (2024-2025)',
      totalAmount: 45000,
      paidAmount: 30000,
      dueAmount: 15000,
      dueDate: new Date(Date.now() + 15 * 86400000),
      status: 'Partial',
      payments: [
        {
          amount: 18000,
          date: new Date(curYear, curMonth - 1, 14), // Last month
          mode: 'Online',
          refNo: 'UPI-987261548',
          receiptNo: 'REC-2024-001'
        },
        {
          amount: 12000,
          date: new Date(curYear, curMonth, 4), // This month
          mode: 'UPI',
          refNo: 'UPI-119284729',
          receiptNo: 'REC-2024-002'
        }
      ]
    });

    // 2. Aarav Patel - Fully Paid
    await Fee.create({
      studentId: createdStudents[1]._id,
      classId: classBca3._id,
      feeType: 'Semester Fee',
      term: 'Semester 3 (2024-2025)',
      totalAmount: 45000,
      paidAmount: 45000,
      dueAmount: 0,
      dueDate: new Date(Date.now() + 10 * 86400000),
      status: 'Paid',
      payments: [
        {
          amount: 25000,
          date: new Date(curYear, curMonth - 1, 22),
          mode: 'Bank Transfer',
          refNo: 'NEFT-889922',
          receiptNo: 'REC-2024-003'
        },
        {
          amount: 20000,
          date: new Date(curYear, curMonth, 7),
          mode: 'Online',
          refNo: 'UPI-443311',
          receiptNo: 'REC-2024-004'
        }
      ]
    });

    // 3. Sneha Verma - Partial
    await Fee.create({
      studentId: createdStudents[2]._id,
      classId: classBca3._id,
      feeType: 'Semester Fee',
      term: 'Semester 3 (2024-2025)',
      totalAmount: 45000,
      paidAmount: 25000,
      dueAmount: 20000,
      dueDate: new Date(Date.now() + 5 * 86400000),
      status: 'Partial',
      payments: [
        {
          amount: 25000,
          date: new Date(curYear, curMonth, 8),
          mode: 'UPI',
          refNo: 'UPI-554422',
          receiptNo: 'REC-2024-005'
        }
      ]
    });

    // 4. Rohit Kumar - Due
    await Fee.create({
      studentId: createdStudents[3]._id,
      classId: classBca1._id,
      feeType: 'Semester Fee',
      term: 'Semester 1 (2024-2025)',
      totalAmount: 42000,
      paidAmount: 15000,
      dueAmount: 27000,
      dueDate: new Date(Date.now() + 20 * 86400000),
      status: 'Partial',
      payments: [
        {
          amount: 15000,
          date: new Date(curYear, curMonth, 2),
          mode: 'Cash',
          refNo: 'CSH-1022',
          receiptNo: 'REC-2024-006'
        }
      ]
    });

    // 5. Priya Singh - Due
    await Fee.create({
      studentId: createdStudents[4]._id,
      classId: classBca1._id,
      feeType: 'Semester Fee',
      term: 'Semester 1 (2024-2025)',
      totalAmount: 42000,
      paidAmount: 0,
      dueAmount: 42000,
      dueDate: new Date(Date.now() + 12 * 86400000),
      status: 'Due',
      payments: []
    });

    // 6. Kunal Kapoor - Class 10 Fee
    await Fee.create({
      studentId: createdStudents[7]._id,
      classId: class10._id,
      feeType: 'Tuition Fee',
      term: 'Annual 2024-2025',
      totalAmount: 35000,
      paidAmount: 35000,
      dueAmount: 0,
      dueDate: new Date(Date.now() + 30 * 86400000),
      status: 'Paid',
      payments: [
        {
          amount: 35000,
          date: new Date(curYear, curMonth, 10),
          mode: 'Bank Transfer',
          refNo: 'NEFT-556677',
          receiptNo: 'REC-2024-007'
        }
      ]
    });

    console.log('[Seeder] Creating dynamic upcoming exams...');
    const examStartDate1 = new Date(Date.now() + 2 * 86400000);
    const examStartDate2 = new Date(Date.now() + 5 * 86400000);
    const examStartDate3 = new Date(Date.now() + 9 * 86400000);
    const examStartDate4 = new Date(Date.now() + 12 * 86400000);

    await Exam.create({
      name: 'Mid-Term Examinations',
      classId: classBca3._id,
      term: 'Mid Semester',
      startDate: examStartDate1,
      endDate: new Date(Date.now() + 15 * 86400000),
      subjects: [
        {
          subjectId: subMath._id,
          subjectName: 'Mathematics',
          date: examStartDate1,
          startTime: '10:00 AM',
          endTime: '12:00 PM',
          roomNo: 'Room 101',
          maxMarks: 100
        },
        {
          subjectId: subEng._id,
          subjectName: 'English',
          date: examStartDate2,
          startTime: '10:00 AM',
          endTime: '12:00 PM',
          roomNo: 'Room 103',
          maxMarks: 100
        },
        {
          subjectId: subCs._id,
          subjectName: 'Computer Science',
          date: examStartDate3,
          startTime: '10:00 AM',
          endTime: '12:00 PM',
          roomNo: 'Room 102',
          maxMarks: 100
        },
        {
          subjectId: subDb._id,
          subjectName: 'Database Management',
          date: examStartDate4,
          startTime: '10:00 AM',
          endTime: '12:00 PM',
          roomNo: 'Room 105',
          maxMarks: 100
        }
      ],
      status: 'Upcoming'
    });

    console.log('[Seeder] Creating comprehensive 7-day Timetable...');
    const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const timetableSlots = [];

    daysOfWeek.forEach((dayName) => {
      timetableSlots.push(
        {
          day: dayName,
          startTime: '09:00 AM',
          endTime: '10:00 AM',
          subjectId: subMath._id,
          subjectName: 'Mathematics',
          teacherName: 'Dr. Rajesh Khanna',
          roomNo: 'Room 101'
        },
        {
          day: dayName,
          startTime: '10:00 AM',
          endTime: '11:00 AM',
          subjectId: subCs._id,
          subjectName: 'Computer Science',
          teacherName: 'Prof. Neha Verma',
          roomNo: 'Room 102'
        },
        {
          day: dayName,
          startTime: '11:30 AM',
          endTime: '12:30 PM',
          subjectId: subEng._id,
          subjectName: 'English',
          teacherName: 'Dr. Ankit Singh',
          roomNo: 'Room 103'
        },
        {
          day: dayName,
          startTime: '01:30 PM',
          endTime: '02:30 PM',
          subjectId: subDb._id,
          subjectName: 'Database Management',
          teacherName: 'Prof. Priya Singh',
          roomNo: 'Room 105'
        }
      );
    });

    await Timetable.create({
      classId: classBca3._id,
      section: 'A',
      slots: timetableSlots
    });

    console.log('[Seeder] Creating Notices...');
    await Notice.create({
      title: 'Mid-term Exam Hall Tickets Released',
      description: 'Hall tickets for BCA 3rd Sem Mid-Term examinations are now available to download.',
      targetAudience: 'All',
      category: 'Exam',
      priority: 'Important',
      createdBy: adminUser._id
    });

    await Notice.create({
      title: 'Fee payment reminder for Term 2',
      description: 'Last date for clearance of outstanding fee dues without penalty is next Friday.',
      targetAudience: 'Students',
      category: 'Fee',
      priority: 'Urgent',
      createdBy: adminUser._id
    });

    console.log('[Seeder] Creating Audit Logs with varied timestamps...');
    const auditEntries = [
      {
        action: 'NEW_STUDENT_ADMISSION',
        entityType: 'Student',
        performedByName: 'John Dominos',
        details: { name: 'Megha Roy (Class 8-A)' },
        createdAt: new Date(Date.now() - 2 * 3600000) // 2 hours ago
      },
      {
        action: 'FEE_PAYMENT_RECEIVED',
        entityType: 'Fee',
        performedByName: 'Accounts Dept',
        details: { student: 'Aarav Patel (BCA 3rd Sem)', amount: 20000 },
        createdAt: new Date(Date.now() - 3.5 * 3600000) // ~3 hours ago
      },
      {
        action: 'EXAM_RESULT_PUBLISHED',
        entityType: 'Result',
        performedByName: 'Examination Cell',
        details: { exam: 'BCA 5th Sem - Semester Exam' },
        createdAt: new Date(Date.now() - 5 * 3600000) // 5 hours ago
      },
      {
        action: 'NEW_NOTICE_POSTED',
        entityType: 'Notice',
        performedByName: 'Admin',
        details: { title: 'Mid-term Exam Hall Tickets Released' },
        createdAt: new Date(Date.now() - 6.5 * 3600000) // 6 hours ago
      },
      {
        action: 'TEACHER_ADDED',
        entityType: 'Teacher',
        performedByName: 'John Dominos',
        details: { name: 'Prof. Priya Singh (RDBMS)' },
        createdAt: new Date(Date.now() - 8 * 3600000) // 8 hours ago
      }
    ];

    for (const log of auditEntries) {
      await AuditLog.create(log);
    }

    console.log('[Seeder] Database successfully populated with realistic dynamic dataset!');
  } catch (error) {
    console.error('[Seeder] Error seeding database:', error);
    process.exit(1);
  }
};

module.exports = seedData;

if (require.main === module) {
  require('dotenv').config();
  const connectDB = require('../config/db');
  connectDB().then(async () => {
    await seedData();
    process.exit(0);
  });
}
