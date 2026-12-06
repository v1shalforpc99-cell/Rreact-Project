import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axiosClient';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import {
  Users,
  GraduationCap,
  CalendarCheck,
  IndianRupee,
  Clock,
  Calendar,
  MoreVertical,
  ChevronRight,
  TrendingUp,
  UserPlus,
  UserCheck,
  BellPlus,
  FileBarChart,
  BookOpen,
  Layers,
  Inbox,
  AlertCircle
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const AdminDashboard = () => {
  const { user, role } = useAuth();
  const isAdmin = role === 'admin';
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [attendanceRange, setAttendanceRange] = useState('7'); // '7' or '30'
  const [feeRange, setFeeRange] = useState('thisMonth'); // 'thisMonth' or 'lastMonth'

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setIsLoading(true);
        const res = await api.get('/dashboard/admin');
        if (res.data?.success) {
          setDashboardData(res.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const stats = dashboardData?.stats || {
    totalStudents: 0,
    totalTeachers: 0,
    todayAttendance: 0,
    feeCollectionMonth: 0,
    pendingDues: 0,
    studentGrowth: 0,
    teacherGrowth: 0,
    attendanceGrowth: 0,
    feeGrowth: 0,
    duesChange: 0
  };

  const attendanceTrend =
    dashboardData?.attendanceTrendRanges?.[attendanceRange] ||
    dashboardData?.attendanceTrend ||
    [];

  const feeCollection =
    dashboardData?.feeCollectionRanges?.[feeRange] ||
    dashboardData?.feeCollection ||
    [];
  const hasFeeData = feeCollection.some((f) => (f.amount || 0) > 0);

  const classDistribution = dashboardData?.classDistribution || [];
  const recentActivities = dashboardData?.recentActivities || [];
  const upcomingExams = dashboardData?.upcomingExams || [];
  const recentStudents = dashboardData?.recentStudents || [];
  const todayTimetable = dashboardData?.todayTimetable || [];

  const formattedCurrentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Header Greeting & Real-time Date Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs md:text-sm text-gray-500 dark:text-gray-400 font-semibold">Good Morning,</div>
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white mt-0.5">
            {user?.name || 'Administrator'}
          </h1>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium">
            Here's what's happening at your institute today.
          </p>
        </div>

        <div className="flex items-center space-x-2.5 px-4 py-2 rounded-xl bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] text-xs md:text-sm font-bold text-gray-700 dark:text-gray-300 shadow-sm w-fit">
          <Calendar className="w-4 h-4 text-blue-500" />
          <span>{formattedCurrentDate}</span>
        </div>
      </div>

      {/* Row of 5 Stat Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-5">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm animate-pulse space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
                <div className="w-14 h-6 rounded-full bg-gray-200 dark:bg-gray-800" />
              </div>
              <div className="w-24 h-3.5 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="w-32 h-7 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="w-24 h-3 rounded bg-gray-200 dark:bg-gray-800" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-5">
          <StatCard
            title="Total Students"
            rawNumber={stats.totalStudents}
            trend={Math.abs(stats.studentGrowth)}
            trendPositive={stats.studentGrowth >= 0}
            trendLabel="from last month"
            color="blue"
            icon={Users}
          />
          <StatCard
            title="Total Teachers"
            rawNumber={stats.totalTeachers}
            trend={Math.abs(stats.teacherGrowth)}
            trendPositive={stats.teacherGrowth >= 0}
            trendLabel="from last month"
            color="purple"
            icon={GraduationCap}
          />
          <StatCard
            title="Today's Attendance"
            rawNumber={stats.todayAttendance}
            suffix="%"
            trend={Math.abs(stats.attendanceGrowth)}
            trendPositive={stats.attendanceGrowth >= 0}
            trendLabel="from yesterday"
            color="emerald"
            icon={CalendarCheck}
          />
          <StatCard
            title="Total Fee Collection"
            prefix="₹ "
            rawNumber={stats.totalFeeCollected ?? stats.feeCollectionMonth ?? 0}
            trend={Math.abs(stats.feeGrowth)}
            trendPositive={stats.feeGrowth >= 0}
            trendLabel={`this month: ₹${(stats.feeCollectionMonth || 0).toLocaleString('en-IN')}`}
            color="rose"
            icon={IndianRupee}
          />
          <StatCard
            title="Pending Dues"
            prefix="₹ "
            rawNumber={stats.pendingDues}
            trend={Math.abs(stats.duesChange)}
            trendPositive={stats.duesChange <= 0}
            trendLabel="from last month"
            color="amber"
            icon={Clock}
          />
        </div>
      )}

      {/* Analytics Row: Attendance Trend + Fee Collection + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Attendance Trend Line Chart */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2.5">
              <CalendarCheck className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Attendance Trend</h3>
            </div>
            <select
              value={attendanceRange}
              onChange={(e) => setAttendanceRange(e.target.value)}
              className="text-xs font-semibold bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-gray-700 dark:text-gray-300 cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
            </select>
          </div>

          {isLoading ? (
            <div className="h-64 lg:h-72 w-full flex items-center justify-center bg-gray-50/50 dark:bg-gray-800/30 rounded-xl animate-pulse">
              <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
            </div>
          ) : attendanceTrend.length === 0 ? (
            <div className="h-64 lg:h-72 w-full flex flex-col items-center justify-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
              <CalendarCheck className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No attendance data recorded</span>
            </div>
          ) : (
            <div className="h-64 lg:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={attendanceTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" strokeOpacity={0.2} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#8E9BB0' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#8E9BB0' }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1E293B',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#FFF'
                    }}
                    formatter={(val) => [`${val}%`, 'Attendance']}
                  />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#FFF' }}
                    activeDot={{ r: 6.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Fee Collection Bar Chart */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2.5">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Fee Collection</h3>
            </div>
            <select
              value={feeRange}
              onChange={(e) => setFeeRange(e.target.value)}
              className="text-xs font-semibold bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 text-gray-700 dark:text-gray-300 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="thisMonth">This Month</option>
              <option value="lastMonth">Last Month</option>
            </select>
          </div>

          {isLoading ? (
            <div className="h-64 lg:h-72 w-full flex items-center justify-center bg-gray-50/50 dark:bg-gray-800/30 rounded-xl animate-pulse">
              <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
            </div>
          ) : feeCollection.length === 0 ? (
            <div className="h-64 lg:h-72 w-full flex flex-col items-center justify-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
              <IndianRupee className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No fee collection in this period</span>
            </div>
          ) : (
            <div className="h-64 lg:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={feeCollection} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" strokeOpacity={0.2} />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#8E9BB0' }} axisLine={false} tickLine={false} />
                  <YAxis
                    domain={hasFeeData ? [0, 'auto'] : [0, 1000]}
                    tickFormatter={(val) => (val >= 100000 ? `₹${(val / 100000).toFixed(1)}L` : `₹${val}`)}
                    tick={{ fontSize: 12, fill: '#8E9BB0' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [`₹ ${Number(value).toLocaleString('en-IN')}`, 'Collected']}
                    contentStyle={{
                      backgroundColor: '#1E293B',
                      borderColor: '#334155',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#FFF'
                    }}
                  />
                  <Bar dataKey="amount" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent Activities List */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Recent Activities</h3>
            <button
              onClick={() => navigate('/admin/students')}
              className="text-xs md:text-sm text-gray-400 hover:text-gray-700 dark:hover:text-white font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((idx) => (
                <div key={idx} className="flex items-center space-x-3.5 animate-pulse">
                  <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-800 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="w-3/4 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                    <div className="w-1/2 h-3 bg-gray-200 dark:bg-gray-800 rounded" />
                  </div>
                  <div className="w-14 h-2.5 bg-gray-200 dark:bg-gray-800 rounded flex-shrink-0" />
                </div>
              ))}
            </div>
          ) : recentActivities.length === 0 ? (
            <div className="h-64 lg:h-72 flex flex-col items-center justify-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
              <Inbox className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No recent activities recorded</span>
            </div>
          ) : (
            <div className="space-y-3.5">
              {recentActivities.map((act) => (
                <div key={act.id} className="flex items-center space-x-3.5">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                      act.color === 'emerald'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : act.color === 'blue'
                        ? 'bg-blue-500/15 text-blue-500'
                        : act.color === 'purple'
                        ? 'bg-purple-500/15 text-purple-500'
                        : act.color === 'pink'
                        ? 'bg-rose-500/15 text-rose-500'
                        : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    <CalendarCheck className="w-4.5 h-4.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-gray-900 dark:text-white truncate text-xs md:text-sm">{act.title}</div>
                    <div className="text-gray-400 truncate text-xs font-medium mt-0.5">{act.subtitle}</div>
                  </div>
                  <div className="text-xs text-gray-400 flex-shrink-0 font-medium">{act.time}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Middle Row: Class-wise Student Distribution + Upcoming Exams + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Class-wise Student Distribution Donut */}
        <div className="lg:col-span-5 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Class-wise Student Distribution</h3>
          </div>

          {isLoading ? (
            <div className="h-56 lg:h-64 flex items-center justify-center animate-pulse">
              <div className="w-32 h-32 rounded-full border-4 border-gray-200 dark:border-gray-800" />
            </div>
          ) : classDistribution.length === 0 ? (
            <div className="h-56 lg:h-64 flex flex-col items-center justify-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
              <Users className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No student distribution data</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center">
              {/* Donut Chart with Dynamic Center Number */}
              <div className="sm:col-span-5 h-56 lg:h-64 relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={classDistribution}
                      innerRadius={62}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="students"
                    >
                      {classDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [value, 'Students']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-extrabold text-gray-900 dark:text-white leading-none">
                    {stats.totalStudents.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] text-gray-400 font-medium mt-1">Total Students</span>
                </div>
              </div>

              {/* Dynamic Legend list */}
              <div className="sm:col-span-7 space-y-2 pl-3 text-xs md:text-sm">
                {classDistribution.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-gray-600 dark:text-gray-300">
                    <div className="flex items-center space-x-2.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="truncate font-medium">{item.name}</span>
                    </div>
                    <div className="flex items-center space-x-3 font-bold">
                      <span>{item.students}</span>
                      <span className="text-gray-400 text-xs w-11 text-right font-medium">{item.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Upcoming Exams */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Upcoming Exams</h3>
            <button
              onClick={() => navigate('/admin/exams')}
              className="text-xs md:text-sm text-gray-400 hover:text-gray-700 dark:hover:text-white font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3.5">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="flex items-center justify-between animate-pulse">
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-xl bg-gray-200 dark:bg-gray-800" />
                    <div className="space-y-1.5">
                      <div className="w-24 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                      <div className="w-16 h-3 bg-gray-200 dark:bg-gray-800 rounded" />
                    </div>
                  </div>
                  <div className="w-16 h-6 rounded-full bg-gray-200 dark:bg-gray-800" />
                </div>
              ))}
            </div>
          ) : upcomingExams.length === 0 ? (
            <div className="h-56 lg:h-64 flex flex-col items-center justify-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
              <Calendar className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No upcoming exams scheduled</span>
            </div>
          ) : (
            <div className="space-y-3.5">
              {upcomingExams.map((exam) => (
                <div key={exam.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3.5">
                    <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-800 text-center flex flex-col justify-center flex-shrink-0 border border-gray-200 dark:border-gray-700 shadow-xs">
                      <span className="text-sm font-extrabold leading-none text-gray-900 dark:text-white">{exam.date}</span>
                      <span className="text-[10px] text-gray-400 uppercase leading-none font-bold mt-0.5">{exam.month}</span>
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white text-xs md:text-sm">{exam.subject}</div>
                      <div className="text-xs text-gray-400 font-medium mt-0.5">{exam.class}</div>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    {exam.countdown}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions (4 Cards) */}
        <div className="lg:col-span-3 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3.5">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/admin/students' : '/admin/attendance')}
              className="p-3.5 md:p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] hover:bg-gray-100 dark:hover:bg-[#1C2130] border border-gray-200/80 dark:border-[#1F2433] text-left transition-all flex flex-col items-center justify-center text-center group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                {isAdmin ? <UserPlus className="w-5 h-5" /> : <CalendarCheck className="w-5 h-5" />}
              </div>
              <span className="text-xs md:text-[13px] font-bold text-gray-800 dark:text-gray-200 mt-1">
                {isAdmin ? 'Add Student' : 'Mark Attendance'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/admin/teachers' : '/admin/results')}
              className="p-3.5 md:p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] hover:bg-gray-100 dark:hover:bg-[#1C2130] border border-gray-200/80 dark:border-[#1F2433] text-left transition-all flex flex-col items-center justify-center text-center group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                <UserCheck className="w-5 h-5" />
              </div>
              <span className="text-xs md:text-[13px] font-bold text-gray-800 dark:text-gray-200 mt-1">
                {isAdmin ? 'Add Teacher' : 'Enter Results'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/notices')}
              className="p-3.5 md:p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] hover:bg-gray-100 dark:hover:bg-[#1C2130] border border-gray-200/80 dark:border-[#1F2433] text-left transition-all flex flex-col items-center justify-center text-center group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-500 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                <BellPlus className="w-5 h-5" />
              </div>
              <span className="text-xs md:text-[13px] font-bold text-gray-800 dark:text-gray-200 mt-1">Create Notice</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/admin/reports' : '/admin/timetable')}
              className="p-3.5 md:p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] hover:bg-gray-100 dark:hover:bg-[#1C2130] border border-gray-200/80 dark:border-[#1F2433] text-left transition-all flex flex-col items-center justify-center text-center group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
                {isAdmin ? <FileBarChart className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
              </div>
              <span className="text-xs md:text-[13px] font-bold text-gray-800 dark:text-gray-200 mt-1">
                {isAdmin ? 'Generate Report' : 'View Timetable'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Students Table + Today's Timetable */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Recent Students Table */}
        <div className="lg:col-span-8 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Recent Students</h3>
            <button
              onClick={() => navigate('/admin/students')}
              className="text-xs md:text-sm text-gray-400 hover:text-gray-700 dark:hover:text-white font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="border-b border-gray-100 dark:border-gray-800 text-gray-400 text-[11px] md:text-xs font-bold uppercase tracking-wider">
                <tr>
                  <th className="pb-3.5">Photo</th>
                  <th className="pb-3.5">Name</th>
                  <th className="pb-3.5">Roll No.</th>
                  <th className="pb-3.5">Class</th>
                  <th className="pb-3.5">Section</th>
                  <th className="pb-3.5">Status</th>
                  <th className="pb-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800/60">
                {isLoading ? (
                  [1, 2, 3, 4].map((idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-3">
                        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-800" />
                      </td>
                      <td className="py-3">
                        <div className="w-24 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                      </td>
                      <td className="py-3">
                        <div className="w-16 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                      </td>
                      <td className="py-3">
                        <div className="w-20 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                      </td>
                      <td className="py-3">
                        <div className="w-8 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                      </td>
                      <td className="py-3">
                        <div className="w-16 h-5.5 bg-gray-200 dark:bg-gray-800 rounded-full" />
                      </td>
                      <td className="py-3 text-right">
                        <div className="w-5 h-5 bg-gray-200 dark:bg-gray-800 rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : recentStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-gray-400 font-medium">
                      No recently admitted students found
                    </td>
                  </tr>
                ) : (
                  recentStudents.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="py-3">
                        <img
                          src={
                            s.photoUrl ||
                            s.avatar ||
                            s.userId?.avatar ||
                            'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150'
                          }
                          alt={s.name}
                          className="w-8 h-8 rounded-full object-cover border border-gray-200 dark:border-gray-700"
                        />
                      </td>
                      <td className="py-3 font-bold text-gray-900 dark:text-white">
                        {s.userId?.name || s.name}
                      </td>
                      <td className="py-3 text-gray-500 dark:text-gray-400 font-medium">{s.rollNo}</td>
                      <td className="py-3 text-gray-700 dark:text-gray-300 font-medium">{s.className || s.classId?.name}</td>
                      <td className="py-3 text-gray-500 dark:text-gray-400 font-medium">{s.section || 'A'}</td>
                      <td className="py-3">
                        <StatusBadge status={s.status || 'Active'} />
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => navigate(`/admin/students`)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors cursor-pointer"
                          title="View Student"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Today's Timetable */}
        <div className="lg:col-span-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Today's Timetable</h3>
            <button
              onClick={() => navigate('/admin/timetable')}
              className="text-xs md:text-sm text-gray-400 hover:text-gray-700 dark:hover:text-white font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3.5">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433] animate-pulse flex items-center justify-between"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-gray-300 dark:bg-gray-700" />
                    <div className="w-20 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                    <div className="w-24 h-3.5 bg-gray-200 dark:bg-gray-800 rounded" />
                  </div>
                  <div className="w-14 h-4.5 bg-gray-200 dark:bg-gray-800 rounded" />
                </div>
              ))}
            </div>
          ) : todayTimetable.length === 0 ? (
            <div className="h-56 lg:h-64 flex flex-col items-center justify-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl">
              <Clock className="w-8 h-8 text-gray-300 dark:text-gray-600 mb-2" />
              <span>No classes scheduled for today</span>
            </div>
          ) : (
            <div className="space-y-3">
              {todayTimetable.map((slot, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433] hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: slot.color }} />
                    <span className="font-mono text-gray-500 dark:text-gray-400 text-xs md:text-sm">{slot.time}</span>
                    <span className="font-bold text-gray-900 dark:text-white truncate max-w-[130px] text-xs md:text-sm">
                      {slot.subject}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-gray-200/70 dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-300 font-semibold">
                      {slot.room}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
