import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../api/axiosClient';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  CalendarCheck,
  CreditCard,
  GraduationCap,
  ArrowLeft,
  Search,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Users,
  X,
  Filter,
  ArrowUpRight,
  Download
} from 'lucide-react';
import toast from 'react-hot-toast';

// ─── Mini Stat Pill ────────────────────────────────────────────
const MiniStat = ({ label, value, color = 'blue', suffix = '' }) => (
  <div className="flex flex-col items-center px-4 py-3 rounded-xl bg-gray-50/70 dark:bg-[#0C0E14] border border-gray-100 dark:border-[#1F2433]">
    <span className={`text-xl font-extrabold text-${color}-600 dark:text-${color}-400 tabular-nums`}>
      {value}{suffix}
    </span>
    <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium mt-0.5 uppercase tracking-wide">{label}</span>
  </div>
);

// ─── Status Dot ────────────────────────────────────────────────
const StatusDot = ({ status }) => {
  const colors = {
    Paid: 'bg-emerald-500',
    Partial: 'bg-amber-500',
    Due: 'bg-blue-500',
    Overdue: 'bg-rose-500'
  };
  return (
    <span className="inline-flex items-center space-x-1.5">
      <span className={`w-2 h-2 rounded-full ${colors[status] || 'bg-gray-400'}`} />
      <span className="text-xs font-medium">{status}</span>
    </span>
  );
};

// ─── Grade Badge ───────────────────────────────────────────────
const GradeBadge = ({ grade }) => {
  const colors = {
    'A+': 'bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-800',
    'A': 'bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-800',
    'B+': 'bg-sky-500/10 text-sky-600 border-sky-200 dark:border-sky-800',
    'B': 'bg-violet-500/10 text-violet-600 border-violet-200 dark:border-violet-800',
    'C': 'bg-amber-500/10 text-amber-600 border-amber-200 dark:border-amber-800',
    'D': 'bg-orange-500/10 text-orange-600 border-orange-200 dark:border-orange-800',
    'F': 'bg-rose-500/10 text-rose-600 border-rose-200 dark:border-rose-800'
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold border ${colors[grade] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {grade}
    </span>
  );
};

// ─── Attendance Bar ────────────────────────────────────────────
const AttendanceBar = ({ percent }) => {
  const barColor = percent >= 90 ? 'bg-emerald-500' : percent >= 75 ? 'bg-blue-500' : percent >= 60 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="flex items-center space-x-2 w-full">
      <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
      <span className="text-xs font-semibold tabular-nums w-12 text-right">{percent}%</span>
    </div>
  );
};

// ─── Pagination Component ──────────────────────────────────────
const Pagination = ({ pagination, onPageChange }) => (
  <div className="flex items-center justify-between text-xs text-gray-500 pt-4 border-t border-gray-100 dark:border-[#1F2433]">
    <span>
      Showing <span className="font-semibold text-gray-800 dark:text-gray-200">{Math.min(pagination.limit, pagination.totalRecords - (pagination.currentPage - 1) * pagination.limit)}</span> of{' '}
      <span className="font-semibold text-gray-800 dark:text-gray-200">{pagination.totalRecords}</span> records
    </span>
    <div className="flex items-center space-x-2">
      <button
        type="button"
        disabled={pagination.currentPage <= 1}
        onClick={() => onPageChange(pagination.currentPage - 1)}
        className="p-1.5 rounded-lg border border-gray-200 dark:border-[#1F2433] hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="font-medium text-gray-700 dark:text-gray-300">
        Page {pagination.currentPage} of {pagination.totalPages || 1}
      </span>
      <button
        type="button"
        disabled={pagination.currentPage >= pagination.totalPages}
        onClick={() => onPageChange(pagination.currentPage + 1)}
        className="p-1.5 rounded-lg border border-gray-200 dark:border-[#1F2433] hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40 transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  </div>
);

// ─── Skeleton Loader ───────────────────────────────────────────
const TableSkeleton = ({ rows = 5, cols = 6 }) => (
  <div className="animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center space-x-4 py-3 border-b border-gray-100 dark:border-[#1F2433]">
        {Array.from({ length: cols }).map((_, j) => (
          <div key={j} className="flex-1 h-4 bg-gray-200 dark:bg-gray-800 rounded-lg" />
        ))}
      </div>
    ))}
  </div>
);

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
const ReportsPage = () => {
  const [activeReport, setActiveReport] = useState(null); // null | 'attendance' | 'fees' | 'academic'
  const [isLoading, setIsLoading] = useState(false);
  const [downloadingType, setDownloadingType] = useState('');
  const [pendingPdfType, setPendingPdfType] = useState('');
  const [classes, setClasses] = useState([]);
  const reportPrintRef = useRef(null);

  // Shared filters
  const [classFilter, setClassFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Attendance-specific
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [attendanceData, setAttendanceData] = useState(null);

  // Fee-specific
  const [statusFilter, setStatusFilter] = useState('');
  const [feeData, setFeeData] = useState(null);

  // Academic-specific
  const [examFilter, setExamFilter] = useState('');
  const [academicData, setAcademicData] = useState(null);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const res = await api.get('/classes');
        if (res.data.success) setClasses(res.data.data);
      } catch (err) { console.error(err); }
    };
    fetchClasses();
  }, []);

  // Reset page when filters change
  useEffect(() => { setCurrentPage(1); }, [classFilter, dateFrom, dateTo, statusFilter, examFilter]);

  // Fetch report data
  const fetchReport = useCallback(async () => {
    if (!activeReport) return;
    setIsLoading(true);
    try {
      if (activeReport === 'attendance') {
        const params = { page: currentPage, limit: 15 };
        if (classFilter) params.classId = classFilter;
        if (dateFrom) {
          params.dateFrom = dateFrom;
          params.startDate = dateFrom;
        }
        if (dateTo) {
          params.dateTo = dateTo;
          params.endDate = dateTo;
        }
        const res = await api.get('/reports/attendance', { params });
        if (res.data.success) setAttendanceData(res.data);
      } else if (activeReport === 'fees') {
        const params = { page: currentPage, limit: 15 };
        if (classFilter) params.classId = classFilter;
        if (statusFilter) params.status = statusFilter;
        const res = await api.get('/reports/fees', { params });
        if (res.data.success) setFeeData(res.data);
      } else if (activeReport === 'academic') {
        const params = { page: currentPage, limit: 15 };
        if (classFilter) params.classId = classFilter;
        if (examFilter) params.examId = examFilter;
        const res = await api.get('/reports/academic', { params });
        if (res.data.success) setAcademicData(res.data);
      }
    } catch (err) {
      toast.error('Failed to load report data');
    } finally {
      setIsLoading(false);
    }
  }, [activeReport, currentPage, classFilter, dateFrom, dateTo, statusFilter, examFilter]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const openReport = (type) => {
    setActiveReport(type);
    setCurrentPage(1);
    setClassFilter('');
    setDateFrom('');
    setDateTo('');
    setStatusFilter('');
    setExamFilter('');
  };

  const closeReport = () => {
    setActiveReport(null);
    setAttendanceData(null);
    setFeeData(null);
    setAcademicData(null);
  };

  const captureReportUiToPdf = async (reportType) => {
    const element = reportPrintRef.current;
    if (!element) return;

    setDownloadingType(reportType);
    try {
      const isDark = document.documentElement.classList.contains('dark');
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: isDark ? '#0C0E14' : '#F8FAFC',
        logging: false,
        windowWidth: Math.max(element.scrollWidth, 1100)
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const printableWidth = pageWidth - margin * 2;
      const printableHeight = pageHeight - margin * 2;

      const imgWidth = printableWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = margin;

      pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= printableHeight;

      while (heightLeft > 0) {
        position = margin - (imgHeight - heightLeft);
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= printableHeight;
      }

      const fileName =
        reportType === 'attendance'
          ? 'ASMS_Attendance_Report.pdf'
          : reportType === 'fees'
          ? 'ASMS_Fee_Report.pdf'
          : 'ASMS_Academic_Report.pdf';
      pdf.save(fileName);
      toast.success('Report PDF downloaded');
    } catch (err) {
      console.error('UI PDF capture error:', err);
      toast.error('Failed to generate PDF');
    } finally {
      setDownloadingType('');
    }
  };

  useEffect(() => {
    if (pendingPdfType && activeReport === pendingPdfType && !isLoading) {
      const timer = setTimeout(() => {
        captureReportUiToPdf(pendingPdfType);
        setPendingPdfType('');
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [pendingPdfType, activeReport, isLoading]);

  const handleDownloadPdf = async (reportType) => {
    if (activeReport !== reportType) {
      setPendingPdfType(reportType);
      openReport(reportType);
      return;
    }
    await captureReportUiToPdf(reportType);
  };

  // ─── Card Definitions ────────────────────────────────────────
  const reportCards = [
    {
      key: 'attendance',
      icon: CalendarCheck,
      color: 'emerald',
      bgClass: 'bg-emerald-500/10',
      textClass: 'text-emerald-600 dark:text-emerald-400',
      borderHover: 'hover:border-emerald-300 dark:hover:border-emerald-800',
      title: 'Student Attendance Report',
      desc: 'Daily attendance breakdown per student with class-wise filtering, attendance percentage, and trend analysis across custom date ranges.'
    },
    {
      key: 'fees',
      icon: CreditCard,
      color: 'rose',
      bgClass: 'bg-rose-500/10',
      textClass: 'text-rose-600 dark:text-rose-400',
      borderHover: 'hover:border-rose-300 dark:hover:border-rose-800',
      title: 'Fee Collection Report',
      desc: 'Revenue summary, pending dues, defaulter tracking, and per-student fee breakdown with status and payment history analysis.'
    },
    {
      key: 'academic',
      icon: GraduationCap,
      color: 'blue',
      bgClass: 'bg-blue-500/10',
      textClass: 'text-blue-600 dark:text-blue-400',
      borderHover: 'hover:border-blue-300 dark:hover:border-blue-800',
      title: 'Academic Performance Report',
      desc: 'Exam results, grade distribution, class average, pass/fail ratios, and individual student performance rankings.'
    }
  ];

  // ─── RENDER: Summary Cards ────────────────────────────────────
  const renderSummaryCards = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {reportCards.map((card) => (
        <div
          key={card.key}
          onClick={() => openReport(card.key)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && openReport(card.key)}
          className={`group text-left bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] ${card.borderHover} rounded-2xl p-6 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between`}
        >
          <div>
            <div className={`w-12 h-12 rounded-xl ${card.bgClass} ${card.textClass} flex items-center justify-center mb-4 transition-transform group-hover:scale-110`}>
              <card.icon className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-base text-gray-900 dark:text-white mb-1.5 flex items-center justify-between">
              {card.title}
              <ArrowUpRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-500 dark:group-hover:text-gray-400 transition-colors" />
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {card.desc}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-[#1F2433] flex items-center justify-between">
            <span className={`text-xs font-semibold ${card.textClass} flex items-center space-x-1.5`}>
              <BarChart3 className="w-3.5 h-3.5" />
              <span>View Live Report</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDownloadPdf(card.key);
              }}
              disabled={downloadingType === card.key}
              className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-[#11141D] hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black text-gray-700 dark:text-gray-200 text-[11px] font-semibold flex items-center space-x-1 transition-colors"
            >
              <Download className="w-3 h-3" />
              <span>{downloadingType === card.key ? 'Generating...' : 'PDF'}</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  // ─── RENDER: Attendance Detailed View ─────────────────────────
  const renderAttendanceDetail = () => {
    const d = attendanceData;
    const studentList = (d?.students || []).filter(
      (s) => s && s.studentName && s.studentName.trim().length > 0
    );

    return (
      <div className="space-y-5">
        {/* Summary Stat Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <MiniStat label="Total Records" value={d?.summary?.totalRecords ?? 0} color="gray" />
          <MiniStat label="Present" value={d?.summary?.presentCount ?? 0} color="emerald" />
          <MiniStat label="Absent" value={d?.summary?.absentCount ?? 0} color="rose" />
          <MiniStat label="On Leave" value={d?.summary?.leaveCount ?? 0} color="amber" />
          <MiniStat label="Attendance Rate" value={d?.summary?.attendanceRate ?? 0} color="blue" suffix="%" />
        </div>

        {/* Daily Trend Mini Chart */}
        {d?.dailyTrend?.length > 0 && (
          <div className="p-4 bg-gray-50/70 dark:bg-[#0C0E14] border border-gray-100 dark:border-[#1F2433] rounded-2xl">
            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center space-x-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <span>Daily Attendance Trend</span>
            </h4>
            <div className="flex items-end space-x-1 h-16 overflow-x-auto">
              {d.dailyTrend.map((day, i) => (
                <div key={i} className="flex flex-col items-center flex-shrink-0" title={`${day.date}: ${day.rate}%`}>
                  <div
                    className={`w-5 rounded-t-md transition-all ${day.rate >= 90 ? 'bg-emerald-500' : day.rate >= 75 ? 'bg-blue-500' : day.rate >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`}
                    style={{ height: `${Math.max(day.rate * 0.6, 4)}px` }}
                  />
                  <span className="text-[8px] text-gray-400 mt-1">{day.date?.slice(8)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
                <tr>
                  <th className="py-3 px-5">Student</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Present</th>
                  <th className="py-3 px-4">Absent</th>
                  <th className="py-3 px-4">Leave</th>
                  <th className="py-3 px-4 w-48">Attendance %</th>
                  <th className="py-3 px-4 text-right">Eligibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                {isLoading ? (
                  <tr>
                    <td colSpan="8" className="p-4">
                      <TableSkeleton rows={5} cols={8} />
                    </td>
                  </tr>
                ) : studentList.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-14 px-4">
                      <div className="flex flex-col items-center justify-center text-gray-400 dark:text-gray-500">
                        <div className="w-12 h-12 rounded-2xl bg-gray-100 dark:bg-[#1F2433] flex items-center justify-center mb-3 text-gray-400">
                          <CalendarCheck className="w-6 h-6" />
                        </div>
                        <p className="font-semibold text-sm text-gray-700 dark:text-gray-300">
                          No attendance records found for the selected criteria
                        </p>
                        <p className="text-xs text-gray-400 mt-1 max-w-sm">
                          Try adjusting your class filter or date range to view attendance activity.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  studentList.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                      <td className="py-3 px-5">
                        <div className="flex items-center space-x-2.5">
                          <img
                            src={s.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(s.studentName)}&background=6366f1&color=fff`}
                            alt={s.studentName}
                            className="w-8 h-8 rounded-full object-cover border border-gray-200 dark:border-gray-700 flex-shrink-0"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(s.studentName)}&background=6366f1&color=fff`;
                            }}
                          />
                          <span className="font-semibold text-gray-900 dark:text-white truncate max-w-[150px]">
                            {s.studentName}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-600 dark:text-gray-300 font-medium">
                        {s.rollNo}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                        {s.className} ({s.section})
                      </td>
                      <td className="py-3 px-4 text-emerald-600 font-bold font-mono">
                        {s.presentDays}
                      </td>
                      <td className="py-3 px-4 text-rose-500 font-bold font-mono">
                        {s.absentDays}
                      </td>
                      <td className="py-3 px-4 text-amber-500 font-bold font-mono">
                        {s.leaveDays}
                      </td>
                      <td className="py-3 px-4">
                        <AttendanceBar percent={s.attendancePercent} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        {s.attendancePercent < 75 ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                            Defaulter (&lt;75%)
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            Eligible
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {studentList.length > 0 && d?.pagination && (
            <div className="px-5 py-3">
              <Pagination pagination={d.pagination} onPageChange={setCurrentPage} />
            </div>
          )}
        </div>
      </div>
    );
  };

  // ─── RENDER: Fee Detailed View ────────────────────────────────
  const renderFeeDetail = () => {
    const d = feeData;
    return (
      <div className="space-y-5">
        {/* Summary Stat Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <MiniStat label="Total Fees" value={`₹${((d?.summary?.totalFees || 0) / 1000).toFixed(0)}K`} color="gray" />
          <MiniStat label="Collected" value={`₹${((d?.summary?.totalCollected || 0) / 1000).toFixed(0)}K`} color="emerald" />
          <MiniStat label="Pending Dues" value={`₹${((d?.summary?.totalDues || 0) / 1000).toFixed(0)}K`} color="rose" />
          <MiniStat label="Collection Rate" value={d?.summary?.collectionRate || 0} color="blue" suffix="%" />
          <MiniStat label="Overdue" value={d?.summary?.overdueCount || 0} color="amber" />
        </div>

        {/* Fee Type Breakdown */}
        {d?.feeTypeBreakdown?.length > 0 && (
          <div className="p-4 bg-gray-50/70 dark:bg-[#0C0E14] border border-gray-100 dark:border-[#1F2433] rounded-2xl">
            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center space-x-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-blue-500" />
              <span>Collection by Fee Type</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {d.feeTypeBreakdown.map((ft, i) => (
                <div key={i} className="p-3 bg-white dark:bg-[#161A26] border border-gray-100 dark:border-[#1F2433] rounded-xl">
                  <div className="text-[10px] text-gray-400 uppercase font-medium mb-1">{ft._id}</div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-sm font-bold text-emerald-600">₹{ft.collected?.toLocaleString()}</span>
                    {ft.pending > 0 && <span className="text-[10px] text-rose-500 font-medium">-₹{ft.pending?.toLocaleString()}</span>}
                  </div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{ft.count} records</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
                <tr>
                  <th className="py-3 px-5">Student</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Fee Type</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-right">Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                {isLoading ? (
                  <tr><td colSpan="8" className="p-4"><TableSkeleton rows={5} cols={8} /></td></tr>
                ) : (d?.feeRecords?.length || 0) === 0 ? (
                  <tr><td colSpan="8" className="text-center py-10 text-gray-400">No fee records found for the selected filters.</td></tr>
                ) : (
                  d.feeRecords.map((r) => (
                    <tr key={r._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                      <td className="py-3 px-5">
                        <div className="flex items-center space-x-2.5">
                          <img src={r.avatar || 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=80'} alt="" className="w-7 h-7 rounded-full object-cover border border-gray-200 dark:border-gray-700" />
                          <div>
                            <div className="font-semibold text-gray-900 dark:text-white truncate max-w-[120px]">{r.studentName}</div>
                            <div className="text-[10px] text-gray-400">{r.rollNo}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{r.className}</td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{r.feeType}</td>
                      <td className="py-3 px-4 text-right font-semibold text-gray-700 dark:text-gray-200">₹{r.totalAmount?.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-600">₹{r.paidAmount?.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right font-semibold text-rose-500">{r.dueAmount > 0 ? `₹${r.dueAmount?.toLocaleString()}` : '—'}</td>
                      <td className="py-3 px-4"><StatusDot status={r.status} /></td>
                      <td className="py-3 px-4 text-gray-500">{r.dueDate ? new Date(r.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {d?.pagination && <div className="px-5 py-3"><Pagination pagination={d.pagination} onPageChange={setCurrentPage} /></div>}
        </div>
      </div>
    );
  };

  // ─── RENDER: Academic Detailed View ───────────────────────────
  const renderAcademicDetail = () => {
    const d = academicData;
    return (
      <div className="space-y-5">
        {/* Summary Stat Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <MiniStat label="Total Students" value={d?.summary?.totalStudents || 0} color="gray" />
          <MiniStat label="Average %" value={d?.summary?.avgPercentage || 0} color="blue" suffix="%" />
          <MiniStat label="Pass Rate" value={d?.summary?.passRate || 0} color="emerald" suffix="%" />
          <MiniStat label="Distinction" value={d?.summary?.distinctionCount || 0} color="violet" />
          <MiniStat label="Failed" value={d?.summary?.failCount || 0} color="rose" />
        </div>

        {/* Grade Distribution */}
        {d?.gradeDistribution?.length > 0 && (
          <div className="p-4 bg-gray-50/70 dark:bg-[#0C0E14] border border-gray-100 dark:border-[#1F2433] rounded-2xl">
            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center space-x-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-violet-500" />
              <span>Grade Distribution</span>
            </h4>
            <div className="flex items-end space-x-3 h-24">
              {d.gradeDistribution.map((g, i) => {
                const maxCount = Math.max(...d.gradeDistribution.map(x => x.count));
                const heightPct = maxCount > 0 ? (g.count / maxCount) * 100 : 0;
                return (
                  <div key={i} className="flex flex-col items-center flex-1">
                    <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300 mb-1">{g.count}</span>
                    <div className="w-full max-w-[40px] rounded-t-lg bg-gradient-to-t from-violet-600 to-violet-400 transition-all" style={{ height: `${Math.max(heightPct * 0.8, 6)}px` }} />
                    <span className="text-[10px] font-semibold text-gray-500 mt-1.5">{g._id}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
                <tr>
                  <th className="py-3 px-5">Rank</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Exam</th>
                  <th className="py-3 px-4 text-right">Marks</th>
                  <th className="py-3 px-4 text-right">Percentage</th>
                  <th className="py-3 px-4">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
                {isLoading ? (
                  <tr><td colSpan="8" className="p-4"><TableSkeleton rows={5} cols={8} /></td></tr>
                ) : (d?.studentResults?.length || 0) === 0 ? (
                  <tr><td colSpan="8" className="text-center py-10 text-gray-400">No academic results found for the selected filters.</td></tr>
                ) : (
                  d.studentResults.map((r) => (
                    <tr key={r._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                      <td className="py-3 px-5">
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                          r.rank <= 3 ? 'bg-amber-500/10 text-amber-600' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                        }`}>
                          {r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : `#${r.rank}`}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2.5">
                          <img src={r.avatar || 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=80'} alt="" className="w-7 h-7 rounded-full object-cover border border-gray-200 dark:border-gray-700" />
                          <span className="font-semibold text-gray-900 dark:text-white truncate max-w-[130px]">{r.studentName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-600 dark:text-gray-300">{r.rollNo}</td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{r.className}</td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-300">{r.examName}</td>
                      <td className="py-3 px-4 text-right font-semibold text-gray-700 dark:text-gray-200">{r.marksObtained}/{r.totalMarks}</td>
                      <td className="py-3 px-4 text-right">
                        <span className={`font-bold tabular-nums ${r.percentage >= 75 ? 'text-emerald-600' : r.percentage >= 50 ? 'text-blue-600' : r.percentage >= 35 ? 'text-amber-600' : 'text-rose-600'}`}>
                          {r.percentage}%
                        </span>
                      </td>
                      <td className="py-3 px-4"><GradeBadge grade={r.grade} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {d?.pagination && <div className="px-5 py-3"><Pagination pagination={d.pagination} onPageChange={setCurrentPage} /></div>}
        </div>
      </div>
    );
  };

  // ─── Active report config ─────────────────────────────────────
  const activeCard = reportCards.find(c => c.key === activeReport);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          {activeReport ? (
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={closeReport}
                className="p-2 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
              </button>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center space-x-2">
                  <span>{activeCard?.title}</span>
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Real-time calculated data from database • Use filters to refine
                </p>
              </div>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                Reports Center
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Interactive real-time reports with live data from the database
              </p>
            </>
          )}
        </div>

        {activeReport && (
          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={() => handleDownloadPdf(activeReport)}
              disabled={downloadingType === activeReport}
              className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold flex items-center space-x-1.5 transition-opacity shadow-sm disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadingType === activeReport ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={closeReport}
              className="px-4 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center space-x-1.5 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Back to Summary</span>
            </button>
          </div>
        )}
      </div>

      {/* Summary Cards (when no report is active) */}
      {!activeReport && renderSummaryCards()}

      {/* Filter Bar (when a report is active) */}
      {activeReport && (
        <div className="p-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center space-x-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>

          {activeReport === 'attendance' && (
            <>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
              />
              <span className="text-xs text-gray-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
              />
            </>
          )}

          {activeReport === 'fees' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Due">Due</option>
              <option value="Overdue">Overdue</option>
            </select>
          )}

          {activeReport === 'academic' && (
            <select
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
            >
              <option value="">All Exams</option>
              {(academicData?.exams || []).map((ex) => (
                <option key={ex._id} value={ex._id}>{ex.name} — {ex.classId?.name || ''}</option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Detailed Report View (Captured 1:1 into PDF) */}
      {activeReport && (
        <div
          ref={reportPrintRef}
          className="space-y-5 p-4 sm:p-5 rounded-3xl bg-[#F8FAFC] dark:bg-[#0C0E14] border border-gray-200/70 dark:border-[#1F2433]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-200/80 dark:border-[#1F2433]">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                ASMS • Official Report Snapshot
              </div>
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">
                {activeCard?.title}
              </h2>
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              Generated: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
          </div>

          {activeReport === 'attendance' && renderAttendanceDetail()}
          {activeReport === 'fees' && renderFeeDetail()}
          {activeReport === 'academic' && renderAcademicDetail()}
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
