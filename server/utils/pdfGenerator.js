const PDFDocument = require('pdfkit');

/**
 * Generate Digital Fee Payment Receipt PDF
 */
const generateFeeReceipt = (fee, student, user) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Header Banner
      doc.rect(40, 40, 515, 60).fill('#0F172A');
      doc.fillColor('#FFFFFF').fontSize(20).text('ASMS INSTITUTE OF TECHNOLOGY', 55, 52, { bold: true });
      doc.fontSize(11).text('FEE PAYMENT ACKNOWLEDGEMENT RECEIPT', 55, 78);

      // Metadata Table
      doc.fillColor('#0F172A').fontSize(10);
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
      const issueDate = new Date().toLocaleDateString('en-GB');

      doc.rect(40, 120, 515, 80).stroke('#CBD5E1');
      doc.text(`Receipt No: ${receiptNo}`, 55, 132);
      doc.text(`Date of Issue: ${issueDate}`, 350, 132);
      doc.text(`Student Name: ${user ? user.name : (student?.name || 'Student')}`, 55, 152);
      doc.text(`Roll Number: ${student?.rollNo || 'N/A'}`, 350, 152);
      doc.text(`Class & Section: ${student?.classId?.name || fee.classId?.name || 'Class'} (${student?.section || 'A'})`, 55, 172);
      doc.text(`Fee Status: ${(fee.status || 'Due').toUpperCase()}`, 350, 172);

      // Details Table Header
      let y = 220;
      doc.rect(40, y, 515, 25).fill('#F1F5F9');
      doc.fillColor('#334155').fontSize(10).font('Helvetica-Bold');
      doc.text('Description', 55, y + 8);
      doc.text('Term / Cycle', 250, y + 8);
      doc.text('Amount (INR)', 450, y + 8, { align: 'right' });

      // Details Row
      y += 25;
      doc.font('Helvetica').fillColor('#0F172A');
      doc.rect(40, y, 515, 30).stroke('#E2E8F0');
      doc.text(fee.feeType || 'Tuition / Academic Fee', 55, y + 10);
      doc.text(fee.term || 'Current Term', 250, y + 10);
      doc.text(`₹ ${(fee.totalAmount || 0).toLocaleString('en-IN')}`, 450, y + 10, { align: 'right' });

      // Summary Box
      y += 50;
      doc.rect(320, y, 235, 90).stroke('#CBD5E1');
      doc.fontSize(10);
      doc.text('Total Invoiced:', 335, y + 15);
      doc.text(`₹ ${(fee.totalAmount || 0).toLocaleString('en-IN')}`, 450, y + 15, { align: 'right' });

      doc.fillColor('#10B981').text('Amount Paid:', 335, y + 35);
      doc.text(`₹ ${(fee.paidAmount || 0).toLocaleString('en-IN')}`, 450, y + 35, { align: 'right' });

      doc.fillColor('#EF4444').text('Balance Due:', 335, y + 55);
      doc.text(`₹ ${(fee.dueAmount || 0).toLocaleString('en-IN')}`, 450, y + 55, { align: 'right' });

      // Footer notes & signature
      doc.fillColor('#64748B').fontSize(9);
      doc.text('This is a computer-generated receipt and requires no physical signature.', 40, 720);
      doc.text('For queries regarding fees, contact accounts@asms.edu', 40, 735);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Generate Academic Report Card PDF
 */
const generateReportCard = (result, student, user, exam) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Header Banner
      doc.rect(40, 40, 515, 65).fill('#1E293B');
      doc.fillColor('#FFFFFF').fontSize(22).text('ACADEMIC PROGRESS REPORT', 55, 52, { bold: true });
      doc.fontSize(11).text(`${(exam.name || 'Semester Exam').toUpperCase()} - PERFORMANCE CARD`, 55, 80);

      // Student Meta
      doc.fillColor('#0F172A').fontSize(10).font('Helvetica');
      doc.rect(40, 125, 515, 75).stroke('#CBD5E1');
      doc.text(`Student Name: ${user?.name || 'Student'}`, 55, 140);
      doc.text(`Roll Number: ${student?.rollNo || 'N/A'}`, 350, 140);
      doc.text(`Class: ${student?.classId?.name || 'BCA'}`, 55, 160);
      doc.text(`Academic Rank: #${result.rank || 1}`, 350, 160);
      doc.text(`Grading Scale: 100 Max Marks`, 55, 180);
      doc.text(`Overall Grade: ${result.grade || 'A'}`, 350, 180);

      // Marks Table
      let y = 220;
      doc.rect(40, y, 515, 25).fill('#F8FAFC');
      doc.fillColor('#334155').font('Helvetica-Bold');
      doc.text('Subject Name', 55, y + 7);
      doc.text('Max Marks', 250, y + 7);
      doc.text('Marks Obtained', 350, y + 7);
      doc.text('Grade', 470, y + 7);

      y += 25;
      doc.font('Helvetica').fillColor('#0F172A');
      (result.marks || []).forEach((item) => {
        doc.rect(40, y, 515, 24).stroke('#E2E8F0');
        doc.text(item.subjectName || 'Subject', 55, y + 7);
        doc.text((item.maxMarks || 100).toString(), 250, y + 7);
        doc.text((item.marksObtained || 0).toString(), 350, y + 7);
        doc.text(item.grade || 'A', 470, y + 7);
        y += 24;
      });

      // Overall Summary Box
      y += 25;
      doc.rect(40, y, 515, 60).fill('#F1F5F9');
      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(11);
      doc.text(`Total Score: ${result.marksObtained || 0} / ${result.totalMarks || 0}`, 60, y + 15);
      doc.text(`Percentage: ${result.percentage || 0}%`, 250, y + 15);
      doc.text(`Final Grade: ${result.grade || 'A'}`, 420, y + 15);
      doc.font('Helvetica').fontSize(10).fillColor('#64748B');
      doc.text(`Remarks: ${result.remarks || 'Good performance throughout the semester.'}`, 60, y + 38);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Generate Attendance PDF Report (Fixes Issue A.2)
 */
const generateAttendancePdfReport = (records, className, dateStr, summaryStats = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      // Header Banner
      doc.rect(40, 40, 515, 60).fill('#0F172A');
      doc.fillColor('#FFFFFF').fontSize(18).text('ASMS INSTITUTE OF TECHNOLOGY', 55, 50, { bold: true });
      doc.fontSize(10).text(`CLASS ATTENDANCE AUDIT REPORT • ${className.toUpperCase()}`, 55, 75);

      // Meta Information Box
      doc.fillColor('#0F172A').fontSize(10).font('Helvetica');
      doc.rect(40, 115, 515, 65).stroke('#CBD5E1');
      doc.text(`Class & Program: ${className}`, 55, 128);
      doc.text(`Date of Record: ${dateStr || new Date().toLocaleDateString('en-GB')}`, 350, 128);
      doc.text(`Total Records: ${records.length}`, 55, 148);
      doc.text(`Present: ${summaryStats.presentCount ?? records.filter(r => r.status === 'Present').length} | Absent: ${summaryStats.absentCount ?? records.filter(r => r.status === 'Absent').length}`, 350, 148);

      // Table Header
      let y = 195;
      doc.rect(40, y, 515, 25).fill('#F1F5F9');
      doc.fillColor('#334155').font('Helvetica-Bold').fontSize(10);
      doc.text('Roll No', 55, y + 7);
      doc.text('Student Name', 160, y + 7);
      doc.text('Status', 350, y + 7);
      doc.text('Remarks', 430, y + 7);

      // Table Rows
      y += 25;
      doc.font('Helvetica').fontSize(9);
      if (records.length === 0) {
        doc.rect(40, y, 515, 30).stroke('#E2E8F0');
        doc.fillColor('#64748B').text('No attendance records logged for this class/date.', 55, y + 10);
      } else {
        records.forEach((rec) => {
          doc.rect(40, y, 515, 22).stroke('#E2E8F0');
          doc.fillColor('#0F172A');
          doc.text(rec.studentId?.rollNo || 'N/A', 55, y + 6);
          doc.text(rec.studentId?.userId?.name || 'Student', 160, y + 6);

          // Status Badge Color
          if (rec.status === 'Present') doc.fillColor('#059669');
          else if (rec.status === 'Absent') doc.fillColor('#DC2626');
          else doc.fillColor('#D97706');
          doc.text(rec.status || 'Present', 350, y + 6);

          doc.fillColor('#64748B');
          doc.text(rec.remarks || '-', 430, y + 6);
          y += 22;

          // Page break if too long
          if (y > 750) {
            doc.addPage();
            y = 40;
          }
        });
      }

      // Footer
      doc.fillColor('#94A3B8').fontSize(8);
      doc.text('Official computer-generated attendance ledger. Verified by ASMS Academic Cell.', 40, 780);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Generate Student Digital PVC ID Card PDF with Scannable QR Code (Feature 3)
 */
const generateStudentIdCard = (student, user, classInfo, qrDataUrl) => {
  return new Promise((resolve, reject) => {
    try {
      // Standard ID Card size canvas centered on A4 page
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const cardWidth = 320;
      const cardHeight = 480;
      const startX = 137; // Centered horizontally: (595 - 320) / 2
      const startY = 80;

      // Outer Card Box (Rounded Border with subtle shadow)
      doc.roundedRect(startX, startY, cardWidth, cardHeight, 16).fill('#FFFFFF');
      doc.roundedRect(startX, startY, cardWidth, cardHeight, 16).stroke('#CBD5E1');

      // Card Header Banner
      doc.save();
      doc.roundedRect(startX, startY, cardWidth, 80, 16).fill('#0F172A');
      doc.restore();
      // Cover bottom radius of top header
      doc.rect(startX, startY + 60, cardWidth, 20).fill('#0F172A');

      doc.fillColor('#FFFFFF').fontSize(14).font('Helvetica-Bold');
      doc.text('ASMS ACADEMY', startX, startY + 20, { width: cardWidth, align: 'center' });
      doc.fontSize(8).font('Helvetica').fillColor('#94A3B8');
      doc.text('STUDENT IDENTITY CARD • ACADEMIC YEAR 2026-27', startX, startY + 38, { width: cardWidth, align: 'center' });
      doc.text('Accredited Autonomous Institution', startX, startY + 50, { width: cardWidth, align: 'center' });

      // Student Photo Box
      const photoSize = 75;
      const photoX = startX + (cardWidth - photoSize) / 2;
      const photoY = startY + 95;

      doc.roundedRect(photoX, photoY, photoSize, photoSize, 10).fill('#F1F5F9');
      doc.roundedRect(photoX, photoY, photoSize, photoSize, 10).stroke('#94A3B8');
      doc.fillColor('#64748B').fontSize(9).font('Helvetica-Bold');
      doc.text('PHOTO', photoX, photoY + 30, { width: photoSize, align: 'center' });

      // Student Name & Roll No
      const nameY = photoY + photoSize + 12;
      doc.fillColor('#0F172A').fontSize(13).font('Helvetica-Bold');
      doc.text(user?.name || 'Student Name', startX, nameY, { width: cardWidth, align: 'center' });

      doc.fillColor('#2563EB').fontSize(10).font('Helvetica-Bold');
      doc.text(`ROLL NO: ${student?.rollNo || 'N/A'}`, startX, nameY + 16, { width: cardWidth, align: 'center' });

      // Details Table
      let infoY = nameY + 36;
      doc.font('Helvetica').fontSize(9).fillColor('#475569');

      const drawRow = (label, val) => {
        doc.font('Helvetica-Bold').fillColor('#64748B').text(label, startX + 25, infoY);
        doc.font('Helvetica').fillColor('#0F172A').text(val, startX + 115, infoY, { width: 175 });
        infoY += 16;
      };

      drawRow('Course / Class:', `${classInfo?.name || student?.classId?.name || 'BCA'} (Sec ${student?.section || 'A'})`);
      drawRow('Contact Phone:', student?.contact?.phone || user?.phone || 'Not Provided');
      drawRow('Emergency Tel:', student?.contact?.emergencyContact || student?.guardianInfo?.phone || 'N/A');
      drawRow('Blood Group:', 'O+ (Verified)');
      drawRow('Valid Till:', '30 June 2027');

      // Scannable QR Code
      if (qrDataUrl) {
        const qrImageBuffer = Buffer.from(qrDataUrl.replace(/^data:image\/png;base64,/, ''), 'base64');
        const qrSize = 65;
        const qrX = startX + (cardWidth - qrSize) / 2;
        const qrY = infoY + 5;
        doc.image(qrImageBuffer, qrX, qrY, { width: qrSize, height: qrSize });
      }

      // Card Footer Band
      doc.roundedRect(startX, startY + cardHeight - 32, cardWidth, 32, 12).fill('#1E293B');
      doc.fillColor('#F8FAFC').fontSize(7.5).font('Helvetica');
      doc.text('Official Property of ASMS. If found, please return to College Admin Office.', startX, startY + cardHeight - 22, { width: cardWidth, align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * Clean Institutional Report PDF Generator (for Reports Center)
 * Matches ASMS UI: crisp white page, minimal borders, clean KPI strip, structured table
 */
const generateStructuredReportPdf = ({
  title,
  subtitle,
  metaLines = [],
  kpis = [],
  columns = [],
  rows = []
}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 36, size: 'A4', bufferPages: true });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const pageWidth = 595.28;
      const margin = 36;
      const contentWidth = pageWidth - margin * 2; // ~523.28

      // 1. Clean Header (White background, sharp institutional typography)
      doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(8);
      doc.text('ASMS  •  ADVANCED STUDENT MANAGEMENT SYSTEM', margin, 36);

      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(17);
      doc.text(title, margin, 50);

      if (subtitle) {
        doc.fillColor('#64748B').font('Helvetica').fontSize(9);
        doc.text(subtitle, margin, 72);
      }

      // Right-aligned metadata (Date & Filters)
      let metaY = 38;
      doc.font('Helvetica').fontSize(8).fillColor('#475569');
      metaLines.forEach((line) => {
        doc.text(line, margin, metaY, { width: contentWidth, align: 'right' });
        metaY += 12;
      });

      // Crisp divider line
      const dividerY = Math.max(90, metaY + 6);
      doc.moveTo(margin, dividerY).lineTo(margin + contentWidth, dividerY).lineWidth(1.5).strokeColor('#0F172A').stroke();

      // 2. KPI Summary Cards Row
      let y = dividerY + 14;
      if (kpis.length > 0) {
        const gap = 8;
        const cardW = (contentWidth - gap * (kpis.length - 1)) / kpis.length;
        const cardH = 44;

        kpis.forEach((kpi, idx) => {
          const x = margin + idx * (cardW + gap);
          doc.roundedRect(x, y, cardW, cardH, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
          doc.fillColor('#64748B').font('Helvetica-Bold').fontSize(7);
          doc.text((kpi.label || '').toUpperCase(), x + 8, y + 9, { width: cardW - 16, ellipsis: true });
          doc.fillColor(kpi.color || '#0F172A').font('Helvetica-Bold').fontSize(12);
          doc.text(String(kpi.value ?? ''), x + 8, y + 22, { width: cardW - 16, ellipsis: true });
        });
        y += cardH + 16;
      }

      // 3. Table Header Helper
      const drawTableHeader = (startY) => {
        doc.rect(margin, startY, contentWidth, 24).fill('#F1F5F9');
        doc.moveTo(margin, startY + 24).lineTo(margin + contentWidth, startY + 24).lineWidth(0.75).strokeColor('#CBD5E1').stroke();
        doc.fillColor('#334155').font('Helvetica-Bold').fontSize(7.5);

        let cx = margin + 8;
        columns.forEach((col) => {
          doc.text((col.header || '').toUpperCase(), cx, startY + 8, {
            width: col.width - 8,
            align: col.align || 'left',
            ellipsis: true
          });
          cx += col.width;
        });
        return startY + 24;
      };

      y = drawTableHeader(y);

      // 4. Table Rows
      const rowH = 22;
      if (rows.length === 0) {
        doc.rect(margin, y, contentWidth, 32).strokeColor('#E2E8F0').lineWidth(0.5).stroke();
        doc.fillColor('#64748B').font('Helvetica').fontSize(9);
        doc.text('No records found matching the selected filters.', margin, y + 11, {
          width: contentWidth,
          align: 'center'
        });
      } else {
        rows.forEach((row, rowIdx) => {
          if (y + rowH > 780) {
            doc.addPage();
            y = drawTableHeader(36);
          }

          if (rowIdx % 2 === 1) {
            doc.rect(margin, y, contentWidth, rowH).fill('#F8FAFC');
          }
          doc.moveTo(margin, y + rowH).lineTo(margin + contentWidth, y + rowH).lineWidth(0.4).strokeColor('#E2E8F0').stroke();

          let cx = margin + 8;
          columns.forEach((col) => {
            const cell = row[col.key];
            const text = typeof cell === 'object' && cell !== null ? cell.text : cell;
            const color = (typeof cell === 'object' && cell?.color) || '#0F172A';
            const bold = typeof cell === 'object' && cell?.bold;

            doc.fillColor(color).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.5);
            doc.text(String(text ?? '—'), cx, y + 7, {
              width: col.width - 8,
              align: col.align || 'left',
              ellipsis: true
            });
            cx += col.width;
          });

          y += rowH;
        });
      }

      // 5. Clean Footer with Page Numbers
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        doc.moveTo(margin, 800).lineTo(margin + contentWidth, 800).lineWidth(0.5).strokeColor('#E2E8F0').stroke();
        doc.fillColor('#94A3B8').font('Helvetica').fontSize(7.5);
        doc.text('ASMS Official Institutional Report  •  Computer Generated', margin, 808);
        doc.text(`Page ${i + 1} of ${range.count}`, margin, 808, { width: contentWidth, align: 'right' });
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = {
  generateFeeReceipt,
  generateReportCard,
  generateAttendancePdfReport,
  generateStudentIdCard,
  generateStructuredReportPdf
};
