import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axiosClient';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import {
  CalendarCheck,
  CreditCard,
  FileText,
  Bell,
  Calendar,
  Download,
  ArrowRight,
  ChevronRight,
  Code,
  BookOpen,
  Database,
  Calculator,
  Quote,
  AlertCircle
} from 'lucide-react';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import toast from 'react-hot-toast';

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/student');
        if (res.data.success) {
          setDashboardData(res.data);
        }
      } catch (err) {
        console.error('Failed to load student dashboard:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const handleDownloadFeeReceipt = async () => {
    setIsDownloading(true);
    try {
      // Fetch fee record id
      const res = await api.get('/fees/student/me');
      if (res.data.data && res.data.data.length > 0) {
        const feeId = res.data.data[0]._id;
        const pdfRes = await api.get(`/fees/${feeId}/receipt`, {
          responseType: 'blob'
        });
        const blob = new Blob([pdfRes.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Fee_Receipt_${(user?.name || 'Student').replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
        toast.success('Fee receipt downloaded successfully');
      } else {
        toast.error('No fee record found for receipt generation');
      }
    } catch (err) {
      toast.error('Failed to download fee receipt');
    } finally {
      setIsDownloading(false);
    }
  };

  const stats = dashboardData?.stats || {
    attendance: 0,
    attendanceGrowth: 0,
    feeDue: 0,
    feeChange: 0,
    upcomingExamsCount: 0,
    unreadNoticesCount: 0,
    isDefaulter: false,
    requiredToReach75: 0
  };

  const attendanceData = dashboardData?.attendance || {
    percentage: 0,
    present: 0,
    absent: 0,
    leave: 0,
    totalDays: 0,
    trend: [],
    isDefaulter: false,
    requiredToReach75: 0
  };

  const attendanceDonutData = [
    { name: 'Present', value: attendanceData.present, color: '#10B981' },
    { name: 'Absent', value: attendanceData.absent, color: '#EF4444' },
    { name: 'Leave', value: attendanceData.leave, color: '#8B5CF6' }
  ];

  const feeStatus = dashboardData?.feeStatus || {
    paidPercentage: 0,
    totalFee: 0,
    paidAmount: 0,
    dueAmount: 0,
    overdue: 0
  };

  const feeDonutData = [
    { name: 'Paid', value: feeStatus.paidAmount, color: '#3B82F6' },
    { name: 'Pending', value: feeStatus.dueAmount + feeStatus.overdue, color: '#10B981' }
  ];

  const todayTimetable = dashboardData?.todayTimetable || [];
  const upcomingExams = dashboardData?.upcomingExams || [];
  const notices = dashboardData?.notices || [];
  const subjects = dashboardData?.subjects || [];

  const getSubjectIcon = (iconName) => {
    switch (iconName) {
      case 'sigma': return <Calculator className="w-4 h-4" />;
      case 'code': return <Code className="w-4 h-4" />;
      case 'book': return <BookOpen className="w-4 h-4" />;
      case 'database': return <Database className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Greeting & Date */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Good Morning,</div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            {user?.name || 'Rahul Sharma'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Here's your academic summary for today.
          </p>
        </div>

        <div className="flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] text-xs font-semibold text-gray-700 dark:text-gray-300 shadow-sm w-fit">
          <Calendar className="w-3.5 h-3.5 text-gray-500" />
          <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Feature 1: 75% Attendance Defaulter Alert Banner */}
      {stats.isDefaulter && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-800 dark:text-rose-300">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-xs sm:text-sm">75% Mandatory Attendance Defaulter Alert</h4>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                Your current attendance is <span className="font-extrabold">{stats.attendance}%</span>. As per university / AICTE regulations, students with attendance below 75% are ineligible for semester exams.
              </p>
            </div>
          </div>
          {stats.requiredToReach75 > 0 && (
            <div className="shrink-0 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold text-center">
              Attend next {stats.requiredToReach75} classes to clear
            </div>
          )}
        </div>
      )}

      {/* Row of 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Attendance"
          rawNumber={stats.attendance}
          suffix="%"
          trend={stats.attendanceGrowth}
          trendPositive={true}
          trendLabel="than last week"
          color="blue"
          icon={CalendarCheck}
        />
        <StatCard
          title="Fee Due"
          prefix="₹ "
          rawNumber={stats.feeDue}
          trend={Math.abs(stats.feeChange)}
          trendPositive={true}
          trendLabel="than last month"
          color="emerald"
          icon={CreditCard}
        />
        <StatCard
          title="Upcoming Exams"
          rawNumber={stats.upcomingExamsCount}
          trendLabel="Next in 5 days"
          color="purple"
          icon={FileText}
        />
        <StatCard
          title="Unread Notices"
          rawNumber={stats.unreadNoticesCount}
          trendLabel="View all →"
          color="amber"
          icon={Bell}
        />
      </div>

      {/* Middle Row: Attendance Overview + Today's Timetable */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Attendance Overview: Area trend + Donut breakdown */}
        <div className="lg:col-span-8 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Attendance Overview</h3>
            <select className="text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 text-gray-700 dark:text-gray-300">
              <option>This Month</option>
              <option>Last 3 Months</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Area Chart */}
            <div className="md:col-span-7 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={attendanceData.trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" strokeOpacity={0.2} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#8E9BB0' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#8E9BB0' }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1E293B',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#FFF'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pct"
                    stroke="#3B82F6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#attGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Donut & Statistics */}
            <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col items-center justify-center p-2">
              <div className="w-32 h-32 relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={attendanceDonutData}
                      innerRadius={38}
                      outerRadius={56}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {attendanceDonutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-base font-extrabold text-gray-900 dark:text-white">92.5%</span>
                  <span className="text-[10px] text-gray-400">Present</span>
                </div>
              </div>

              <div className="w-full mt-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-gray-600 dark:text-gray-300">Present</span>
                  </div>
                  <span className="font-semibold text-gray-900 dark:text-white">{attendanceData.present}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="text-gray-600 dark:text-gray-300">Absent</span>
                  </div>
                  <span className="font-semibold text-gray-900 dark:text-white">{attendanceData.absent}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                    <span className="text-gray-600 dark:text-gray-300">Leave</span>
                  </div>
                  <span className="font-semibold text-gray-900 dark:text-white">{attendanceData.leave}</span>
                </div>
                <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-gray-400">
                  <span>Total Days</span>
                  <span className="font-bold text-gray-700 dark:text-gray-300">{attendanceData.totalDays}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Today's Timetable */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Today's Timetable</h3>
            <button
              onClick={() => navigate('/student/timetable')}
              className="text-xs text-gray-400 hover:text-gray-700 dark:hover:text-white font-medium"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {todayTimetable.length === 0 ? (
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] text-xs text-gray-400 text-center">
                No lecture periods scheduled for today.
              </div>
            ) : (
              todayTimetable.map((slot, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]"
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      slot.color === 'blue' ? 'bg-blue-500/15 text-blue-500' :
                      slot.color === 'purple' ? 'bg-purple-500/15 text-purple-500' :
                      slot.color === 'emerald' ? 'bg-emerald-500/15 text-emerald-500' :
                      'bg-amber-500/15 text-amber-500'
                    }`}>
                      {getSubjectIcon(slot.icon)}
                    </div>
                    <div>
                      <div className="text-[11px] text-gray-400 font-mono">{slot.time}</div>
                      <div className="text-xs font-semibold text-gray-900 dark:text-white">{slot.subject}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-gray-200/70 dark:bg-gray-800 text-[10px] text-gray-600 dark:text-gray-400 font-medium">
                    {slot.room}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Row: Fee Status + Upcoming Exams + Recent Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Fee Status Card */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">Fee Status</h3>
              <button
                onClick={() => navigate('/student/fees')}
                className="text-xs text-gray-400 hover:text-gray-700 dark:hover:text-white flex items-center font-medium"
              >
                <span>View Details</span>
                <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </button>
            </div>

            <div className="flex items-center space-x-4 mb-4">
              <div className="w-24 h-24 relative flex items-center justify-center flex-shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={feeDonutData}
                      innerRadius={30}
                      outerRadius={44}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      <Cell fill="#3B82F6" />
                      <Cell fill="#10B981" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-sm font-extrabold text-gray-900 dark:text-white">{feeStatus.paidPercentage}%</span>
                  <span className="text-[9px] text-gray-400">Paid</span>
                </div>
              </div>

              <div className="flex-1 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Fee</span>
                  <span className="font-semibold text-gray-900 dark:text-white">₹ {feeStatus.totalFee.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Paid Amount</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">₹ {feeStatus.paidAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Due Amount</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">₹ {feeStatus.dueAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Overdue</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">₹ {feeStatus.overdue.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadFeeReceipt}
            disabled={isDownloading}
            className="w-full py-2.5 px-3 rounded-xl bg-gray-100 dark:bg-[#11141D] hover:bg-gray-200 dark:hover:bg-[#1C2130] border border-gray-200 dark:border-[#1F2433] text-xs font-semibold text-gray-900 dark:text-white transition-colors flex items-center justify-center space-x-2"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            <span>{isDownloading ? 'Generating Receipt...' : 'Download Fee Receipt'}</span>
          </button>
        </div>

        {/* Upcoming Exams Card */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Upcoming Exams</h3>
            <button
              onClick={() => navigate('/student/results')}
              className="text-xs text-gray-400 hover:text-gray-700 dark:hover:text-white font-medium"
            >
              View All
            </button>
          </div>

          <div className="space-y-3">
            {upcomingExams.length === 0 ? (
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] text-xs text-gray-400 text-center">
                No upcoming exams scheduled.
              </div>
            ) : (
              upcomingExams.map((exam, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center flex-shrink-0 text-center">
                      <span className="text-xs font-bold text-gray-900 dark:text-white leading-none">{exam.date}</span>
                      <span className="text-[9px] text-gray-400 font-semibold uppercase leading-none mt-0.5">{exam.month}</span>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-900 dark:text-white">{exam.title}</div>
                      <div className="text-[10px] text-gray-400 font-mono mt-0.5">{exam.time}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    {exam.countdown}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Notices Card */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">Recent Notices</h3>
            <button
              onClick={() => navigate('/student/notices')}
              className="text-xs text-gray-400 hover:text-gray-700 dark:hover:text-white font-medium"
            >
              View All
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {notices.length === 0 ? (
              <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] text-xs text-gray-400 text-center">
                No recent notices or circulars.
              </div>
            ) : (
              notices.map((n) => (
                <div key={n.id} className="p-2.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-2 truncate">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: n.color }} />
                      <span className="font-semibold text-gray-900 dark:text-white truncate">{n.title}</span>
                    </div>
                    <span className="text-[10px] text-gray-400 flex-shrink-0">{n.time}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 pl-4 line-clamp-1">{n.desc}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: My Subjects Table + Inspirational Quote Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* My Subjects Table */}
        <div className="lg:col-span-8 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">My Subjects</h3>
            <button
              onClick={() => navigate('/student/timetable')}
              className="text-xs text-gray-400 hover:text-gray-700 dark:hover:text-white font-medium"
            >
              View All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-100 dark:border-gray-800 text-gray-400 text-[11px] font-semibold uppercase">
                <tr>
                  <th className="pb-3">Subject</th>
                  <th className="pb-3">Code</th>
                  <th className="pb-3">Teacher</th>
                  <th className="pb-3">Attendance</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/60">
                {subjects.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-gray-400 text-xs">
                      No enrolled subjects found for your registered class.
                    </td>
                  </tr>
                ) : (
                  subjects.map((sub, i) => (
                    <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="py-3 flex items-center space-x-2 font-semibold text-gray-900 dark:text-white">
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                          sub.color === 'rose' ? 'bg-rose-500/15 text-rose-500' :
                          sub.color === 'purple' ? 'bg-purple-500/15 text-purple-500' :
                          sub.color === 'emerald' ? 'bg-emerald-500/15 text-emerald-500' :
                          'bg-amber-500/15 text-amber-500'
                        }`}>
                          <BookOpen className="w-3.5 h-3.5" />
                        </span>
                        <span>{sub.name}</span>
                      </td>
                      <td className="py-3 font-mono text-gray-500 dark:text-gray-400">{sub.code}</td>
                      <td className="py-3 text-gray-600 dark:text-gray-300">{sub.teacher}</td>
                      <td className="py-3 font-semibold text-gray-900 dark:text-white">{sub.attendance}</td>
                      <td className="py-3 text-right">
                        <StatusBadge status={sub.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Motivational Banner matching reference */}
        <div className="lg:col-span-4 bg-gradient-to-br from-gray-50 to-gray-100/60 dark:from-[#161A26] dark:to-[#11141D] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <Quote className="w-8 h-8 text-blue-500/40 mb-3" />
            <blockquote className="text-base font-bold text-gray-900 dark:text-white leading-snug mb-2">
              "Small steps every day lead to big results."
            </blockquote>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Keep going, {user?.name?.split(' ')[0] || 'Rahul'}!
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-200/60 dark:border-gray-800 flex justify-end">
            <svg className="w-36 h-24 text-gray-400 dark:text-gray-600 opacity-60" viewBox="0 0 160 100" fill="none">
              <rect x="20" y="50" width="80" height="6" rx="3" fill="currentColor" />
              <rect x="30" y="56" width="4" height="25" fill="currentColor" />
              <rect x="86" y="56" width="4" height="25" fill="currentColor" />
              <circle cx="120" cy="40" r="14" fill="#3B82F6" fillOpacity="0.4" />
              <path d="M105 80 C105 60, 135 60, 135 80" fill="#3B82F6" fillOpacity="0.4" />
              <rect x="40" y="32" width="28" height="18" rx="2" fill="currentColor" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
