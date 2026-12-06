import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import { CalendarCheck, CheckCircle2, XCircle, Clock, AlertTriangle, AlertCircle } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import toast from 'react-hot-toast';

const StudentAttendancePage = () => {
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const res = await api.get('/attendance/student/me');
        if (res.data.success) {
          setAttendanceSummary(res.data.summary);
          setHistory(res.data.history || []);
        }
      } catch (err) {
        toast.error('Failed to load attendance');
      } finally {
        setIsLoading(false);
      }
    };
    fetchAttendance();
  }, []);

  const summary = attendanceSummary || {
    totalDays: 0,
    present: 0,
    absent: 0,
    leave: 0,
    percentage: 0,
    isDefaulter: false,
    requiredToReach75: 0
  };

  const isBelow75 = summary.totalDays > 0 && summary.percentage < 75;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Attendance Record
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Your official presence record for the current semester
        </p>
      </div>

      {/* Feature 1: 75% Minimum Attendance Defaulter Banner */}
      {isBelow75 && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-800 dark:text-rose-300">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-xs sm:text-sm">75% Mandatory Attendance Defaulter Alert</h4>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">
                Your attendance is currently <span className="font-extrabold">{summary.percentage}%</span> (minimum required: 75.0%). Under university examination bylaws, you are listed as an attendance defaulter.
              </p>
            </div>
          </div>
          {summary.requiredToReach75 > 0 && (
            <div className="shrink-0 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold text-center">
              Attend next {summary.requiredToReach75} classes to clear
            </div>
          )}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Overall Percentage</div>
          <div className={`text-3xl font-extrabold ${isBelow75 ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'}`}>
            {summary.percentage}%
          </div>
          <div className={`text-[11px] font-semibold mt-1 ${
            summary.totalDays === 0
              ? 'text-gray-400'
              : isBelow75
              ? 'text-rose-600 dark:text-rose-400'
              : 'text-emerald-600 dark:text-emerald-400'
          }`}>
            {summary.totalDays === 0
              ? 'Status: No sessions recorded'
              : isBelow75
              ? 'Status: Defaulter (<75%)'
              : 'Status: Eligible for exams (≥75%)'}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Present Days</div>
          <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{summary.present}</div>
          <div className="text-[11px] text-gray-400 mt-1">out of {summary.totalDays} sessions</div>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Absent Days</div>
          <div className="text-3xl font-extrabold text-rose-600 dark:text-rose-400">{summary.absent}</div>
          <div className="text-[11px] text-gray-400 mt-1">unexcused absences</div>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Approved Leave</div>
          <div className="text-3xl font-extrabold text-purple-600 dark:text-purple-400">{summary.leave}</div>
          <div className="text-[11px] text-gray-400 mt-1">medical / sanctioned</div>
        </div>
      </div>

      {/* History Log */}
      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Recent Attendance Sessions</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
              <tr>
                <th className="py-3.5 px-5">Date</th>
                <th className="py-3.5 px-4">Day</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {history.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-8 text-center text-gray-400 text-xs">
                    No attendance records logged for your profile yet.
                  </td>
                </tr>
              ) : (
                history.map((rec) => {
                  const dateObj = new Date(rec.date);
                  return (
                    <tr key={rec._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20">
                      <td className="py-3 px-5 font-mono text-gray-900 dark:text-white">
                        {dateObj.toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-gray-500">
                        {dateObj.toLocaleDateString('en-US', { weekday: 'long' })}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="py-3 px-5 text-right text-gray-400">
                        {rec.remarks || 'Regular lecture attendance'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentAttendancePage;
