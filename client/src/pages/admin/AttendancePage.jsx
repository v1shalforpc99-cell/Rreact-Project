import React, { useState, useEffect, useRef } from 'react';
import api from '../../api/axiosClient';
import { CalendarCheck, Download, Save, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';
import { animateStaggerRows } from '../../animations/gsapUtils';
import toast from 'react-hot-toast';

const AttendancePage = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const tableRef = useRef(null);

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const res = await api.get('/classes');
        if (res.data.success && res.data.data.length > 0) {
          setClasses(res.data.data);
          setSelectedClass(res.data.data[0]._id);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchClasses();
  }, []);

  useEffect(() => {
    if (!selectedClass) return;

    const loadClassStudents = async () => {
      setIsLoading(true);
      try {
        // Fetch students of class
        const studRes = await api.get('/students', { params: { classId: selectedClass, limit: 100 } });
        // Fetch existing attendance for this class & date
        const attRes = await api.get('/attendance', { params: { classId: selectedClass, date: selectedDate } });

        const attDict = {};
        if (attRes.data.success) {
          attRes.data.data.forEach((rec) => {
            const sId = rec.studentId?._id || rec.studentId;
            attDict[sId] = rec.status;
          });
        }

        if (studRes.data.success) {
          setStudents(studRes.data.data);
          const initialMap = {};
          studRes.data.data.forEach((s) => {
            initialMap[s._id] = attDict[s._id] || 'Present';
          });
          setAttendanceMap(initialMap);
        }
      } catch (err) {
        toast.error('Failed to load students for attendance');
      } finally {
        setIsLoading(false);
        setTimeout(() => {
          animateStaggerRows(tableRef);
        }, 100);
      }
    };

    loadClassStudents();
  }, [selectedClass, selectedDate]);

  const handleStatusChange = (studentId, status) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleMarkAll = (status) => {
    const updated = {};
    students.forEach((s) => {
      updated[s._id] = status;
    });
    setAttendanceMap(updated);
    toast(`All marked as ${status}`);
  };

  const handleSaveAttendance = async () => {
    setIsSaving(true);
    try {
      const records = Object.entries(attendanceMap).map(([studentId, status]) => ({
        studentId,
        status
      }));

      const res = await api.post('/attendance/bulk', {
        classId: selectedClass,
        date: selectedDate,
        records
      });

      if (res.data.success) {
        toast.success(`Daily attendance saved (${records.length} records)`);
      }
    } catch (err) {
      toast.error('Failed to save attendance');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPdfReport = async () => {
    try {
      const res = await api.get('/reports/attendance/pdf', {
        params: { classId: selectedClass, date: selectedDate },
        responseType: 'blob'
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Attendance_Report_${selectedDate}.pdf`;
      a.click();
      toast.success('Attendance report downloaded');
    } catch (err) {
      toast.error('Failed to download report');
    }
  };

  const presentCount = Object.values(attendanceMap).filter((s) => s === 'Present').length;
  const absentCount = Object.values(attendanceMap).filter((s) => s === 'Absent').length;
  const leaveCount = Object.values(attendanceMap).filter((s) => s === 'Leave').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Daily Attendance Management
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Record daily classroom attendance with bulk actions and automated tracking
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={handleDownloadPdfReport}
            className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] bg-white dark:bg-[#161A26] hover:bg-gray-50 dark:hover:bg-[#1C2130] text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors flex items-center space-x-2"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            <span>Export PDF</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAttendance}
            disabled={isSaving || students.length === 0}
            className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Attendance'}</span>
          </button>
        </div>
      </div>

      {/* Selector controls & live stats */}
      <div className="p-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Class / Course</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none"
            >
              {classes.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none"
            />
          </div>
        </div>

        {/* Quick bulk presets & Counter */}
        <div className="flex items-center space-x-4 text-xs">
          <div className="flex items-center space-x-3 bg-gray-50 dark:bg-[#0C0E14] px-3 py-1.5 rounded-xl border border-gray-100 dark:border-[#1F2433]">
            <span className="text-emerald-600 font-semibold">Present: {presentCount}</span>
            <span className="text-rose-600 font-semibold">Absent: {absentCount}</span>
            <span className="text-purple-600 font-semibold">Leave: {leaveCount}</span>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => handleMarkAll('Present')}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-500/20"
            >
              All Present
            </button>
            <button
              type="button"
              onClick={() => handleMarkAll('Absent')}
              className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold hover:bg-rose-500/20"
            >
              All Absent
            </button>
          </div>
        </div>
      </div>

      {/* Attendance Grid */}
      <div
        ref={tableRef}
        className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-xs font-semibold uppercase">
              <tr>
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-4">Roll No</th>
                <th className="py-3.5 px-4">Section</th>
                <th className="py-3.5 px-6 text-center">Status (Mark for Today)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan="4" className="text-center py-10 text-gray-400">Loading student roster...</td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-10 text-gray-400">No students enrolled in this class.</td>
                </tr>
              ) : (
                students.map((s) => {
                  const currentStatus = attendanceMap[s._id] || 'Present';
                  return (
                    <tr key={s._id} className="stagger-item hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                      <td className="py-3 px-5">
                        <div className="flex items-center space-x-3">
                          <img
                            src={s.photoUrl || s.userId?.avatar || 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150'}
                            alt={s.userId?.name}
                            className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-gray-700"
                          />
                          <div>
                            <div className="text-sm font-semibold text-gray-900 dark:text-white">{s.userId?.name}</div>
                            <div className="text-xs text-gray-400">{s.userId?.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-gray-700 dark:text-gray-300">
                        {s.rollNo}
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        Section {s.section || 'A'}
                      </td>
                      <td className="py-3 px-6">
                        <div className="flex items-center justify-center space-x-3">
                          <label className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                            currentStatus === 'Present'
                              ? 'bg-emerald-500 text-white font-bold shadow-sm shadow-emerald-500/20'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
                          }`}>
                            <input
                              type="radio"
                              name={`att-${s._id}`}
                              value="Present"
                              checked={currentStatus === 'Present'}
                              onChange={() => handleStatusChange(s._id, 'Present')}
                              className="hidden"
                            />
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Present</span>
                          </label>

                          <label className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                            currentStatus === 'Absent'
                              ? 'bg-rose-500 text-white font-bold shadow-sm shadow-rose-500/20'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
                          }`}>
                            <input
                              type="radio"
                              name={`att-${s._id}`}
                              value="Absent"
                              checked={currentStatus === 'Absent'}
                              onChange={() => handleStatusChange(s._id, 'Absent')}
                              className="hidden"
                            />
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Absent</span>
                          </label>

                          <label className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl cursor-pointer transition-all ${
                            currentStatus === 'Leave'
                              ? 'bg-purple-500 text-white font-bold shadow-sm shadow-purple-500/20'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200'
                          }`}>
                            <input
                              type="radio"
                              name={`att-${s._id}`}
                              value="Leave"
                              checked={currentStatus === 'Leave'}
                              onChange={() => handleStatusChange(s._id, 'Leave')}
                              className="hidden"
                            />
                            <Clock className="w-3.5 h-3.5" />
                            <span>Leave</span>
                          </label>
                        </div>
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

export default AttendancePage;
