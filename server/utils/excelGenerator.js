const ExcelJS = require('exceljs');

const exportStudentsExcel = async (students) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Students');

  worksheet.columns = [
    { header: 'Roll No', key: 'rollNo', width: 16 },
    { header: 'Full Name', key: 'name', width: 25 },
    { header: 'Email', key: 'email', width: 28 },
    { header: 'Class', key: 'className', width: 18 },
    { header: 'Section', key: 'section', width: 10 },
    { header: 'Gender', key: 'gender', width: 12 },
    { header: 'Contact', key: 'phone', width: 16 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Admission Date', key: 'admissionDate', width: 16 }
  ];

  // Styling header row
  worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E293B' }
  };

  students.forEach((s) => {
    worksheet.addRow({
      rollNo: s.rollNo,
      name: s.userId?.name || 'N/A',
      email: s.userId?.email || 'N/A',
      className: s.classId?.name || 'N/A',
      section: s.section || 'A',
      gender: s.gender || 'Male',
      phone: s.contact?.phone || s.userId?.phone || '',
      status: s.status || 'Active',
      admissionDate: s.admissionDate ? new Date(s.admissionDate).toLocaleDateString() : ''
    });
  });

  return await workbook.xlsx.writeBuffer();
};

const exportFeesExcel = async (fees) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Fee Ledger');

  worksheet.columns = [
    { header: 'Student Name', key: 'name', width: 25 },
    { header: 'Roll No', key: 'rollNo', width: 16 },
    { header: 'Class', key: 'className', width: 18 },
    { header: 'Fee Type', key: 'feeType', width: 18 },
    { header: 'Total (INR)', key: 'totalAmount', width: 14 },
    { header: 'Paid (INR)', key: 'paidAmount', width: 14 },
    { header: 'Due (INR)', key: 'dueAmount', width: 14 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Due Date', key: 'dueDate', width: 16 }
  ];

  worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F172A' }
  };

  fees.forEach((f) => {
    worksheet.addRow({
      name: f.studentId?.userId?.name || 'N/A',
      rollNo: f.studentId?.rollNo || 'N/A',
      className: f.classId?.name || 'N/A',
      feeType: f.feeType,
      totalAmount: f.totalAmount,
      paidAmount: f.paidAmount,
      dueAmount: f.dueAmount,
      status: f.status,
      dueDate: f.dueDate ? new Date(f.dueDate).toLocaleDateString() : ''
    });
  });

  return await workbook.xlsx.writeBuffer();
};

/**
 * Generate Sample Template for Bulk Student Import (Feature 2)
 */
const generateStudentImportTemplate = async () => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Student_Admission_Template');

  worksheet.columns = [
    { header: 'Full Name *', key: 'name', width: 22 },
    { header: 'Email *', key: 'email', width: 26 },
    { header: 'Roll Number *', key: 'rollNo', width: 18 },
    { header: 'Class / Course Name *', key: 'className', width: 22 },
    { header: 'Section', key: 'section', width: 12 },
    { header: 'Gender (Male/Female/Other)', key: 'gender', width: 24 },
    { header: 'Student Phone', key: 'phone', width: 18 },
    { header: 'Initial Password', key: 'password', width: 18 },
    { header: 'Guardian Name', key: 'guardianName', width: 20 },
    { header: 'Guardian Phone', key: 'guardianPhone', width: 18 }
  ];

  worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F172A' }
  };

  // Sample placeholder row
  worksheet.addRow({
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    rollNo: 'CLS/2026/050',
    className: 'BCA 1st Sem',
    section: 'A',
    gender: 'Male',
    phone: '9876543210',
    password: 'password123',
    guardianName: 'Ramesh Sharma',
    guardianPhone: '9876543211'
  });

  worksheet.addRow({
    name: 'Pooja Verma',
    email: 'pooja.verma@example.com',
    rollNo: 'CLS/2026/051',
    className: 'BCA 1st Sem',
    section: 'B',
    gender: 'Female',
    phone: '9812345678',
    password: 'password123',
    guardianName: 'Suresh Verma',
    guardianPhone: '9812345679'
  });

  return await workbook.xlsx.writeBuffer();
};

/**
 * Parse Uploaded Excel Buffer for Bulk Student Import (Feature 2)
 */
const parseStudentsExcel = async (buffer) => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const worksheet = workbook.worksheets[0];

  const students = [];
  if (!worksheet) return students;

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // Skip header

    const name = row.getCell(1).text?.trim();
    const email = row.getCell(2).text?.trim();
    const rollNo = row.getCell(3).text?.trim();
    const className = row.getCell(4).text?.trim();
    const section = row.getCell(5).text?.trim() || 'A';
    const gender = row.getCell(6).text?.trim() || 'Male';
    const phone = row.getCell(7).text?.trim() || '';
    const password = row.getCell(8).text?.trim() || 'password123';
    const guardianName = row.getCell(9).text?.trim() || '';
    const guardianPhone = row.getCell(10).text?.trim() || '';

    if (name && email && rollNo && className) {
      students.push({
        name,
        email: email.toLowerCase(),
        rollNo,
        className,
        section,
        gender: ['Male', 'Female', 'Other'].includes(gender) ? gender : 'Male',
        phone,
        password,
        guardianName,
        guardianPhone
      });
    }
  });

  return students;
};

module.exports = {
  exportStudentsExcel,
  exportFeesExcel,
  generateStudentImportTemplate,
  parseStudentsExcel
};
