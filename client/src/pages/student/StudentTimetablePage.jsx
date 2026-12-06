import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import { Calendar, Clock, BookOpen, User, MapPin, Search, Filter, Layers } from 'lucide-react';
import toast from 'react-hot-toast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const StudentTimetablePage = () => {
  const [timetableData, setTimetableData] = useState([]);
  const [courseLabel, setCourseLabel] = useState('Your Enrolled Course');
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [dayFilter, setDayFilter] = useState('All');

  const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        const res = await api.get('/timetable');
        if (res.data.success) {
          const meta = res.data.studentMeta;
          if (Array.isArray(res.data.data) && res.data.data.length > 0) {
            const schedule = res.data.data[0];
            const cName = schedule.classId?.name || meta?.className || 'Enrolled Course';
            const sec = schedule.section || meta?.section || 'A';
            setCourseLabel(`${cName} • Section ${sec}`);
            setTimetableData(schedule.slots || []);
          } else {
            if (meta?.className) {
              setCourseLabel(`${meta.className} • Section ${meta.section || 'A'}`);
            }
            setTimetableData([]);
          }
        }
      } catch (err) {
        toast.error('Failed to load class timetable');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTimetable();
  }, []);

  const matchesSearch = (slot) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const subName = (slot.subjectId?.name || slot.subjectName || '').toLowerCase();
    const subCode = (slot.subjectId?.code || '').toLowerCase();
    const tchName = (slot.teacherId?.userId?.name || slot.teacherName || '').toLowerCase();
    const room = (slot.roomNo || '').toLowerCase();
    return subName.includes(q) || subCode.includes(q) || tchName.includes(q) || room.includes(q);
  };

  const visibleDays =
    dayFilter === 'All'
      ? DAYS
      : dayFilter === 'Today'
      ? DAYS.filter((d) => d === todayName)
      : DAYS.filter((d) => d === dayFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Class Timetable & Schedule
          </h1>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Weekly lecture periods, faculty contacts, and classroom locations
          </p>
        </div>

        <div className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-xs font-bold w-fit">
          <Layers className="w-3.5 h-3.5" />
          <span>{courseLabel}</span>
        </div>
      </div>

      {/* Search & Day Filter Toolbar */}
      <div className="p-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject, faculty, or room..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
              className="px-3.5 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 font-medium focus:outline-none"
            >
              <option value="All">All Days</option>
              <option value="Today">Today ({todayName})</option>
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
          {timetableData.length} Weekly Lecture{timetableData.length === 1 ? '' : 's'}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-16 text-sm text-gray-400">Loading your weekly timetable...</div>
      ) : timetableData.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl shadow-sm">
          <Calendar className="w-10 h-10 text-gray-400 mx-auto mb-3 opacity-50" />
          <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
            No Timetable Published for {courseLabel}
          </h3>
          <p className="text-xs sm:text-sm text-gray-400 mt-1 max-w-md mx-auto">
            Your department coordinator has not configured active lecture slots for this course yet.
          </p>
        </div>
      ) : visibleDays.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl shadow-sm">
          <Calendar className="w-10 h-10 text-gray-400 mx-auto mb-2 opacity-50" />
          <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">No Classes Today ({todayName})</h3>
          <p className="text-xs text-gray-400 mt-1">Switch the filter to "All Days" to view your weekly schedule.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleDays.map((day) => {
            const daySlots = timetableData.filter((s) => s.day === day && matchesSearch(s));
            const isToday = day === todayName;

            return (
              <div
                key={day}
                className={`bg-white dark:bg-[#161A26] border rounded-2xl p-5 shadow-sm flex flex-col justify-between ${
                  isToday
                    ? 'border-blue-500/50 ring-1 ring-blue-500/20'
                    : 'border-gray-200 dark:border-[#1F2433]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm sm:text-base text-gray-900 dark:text-white">{day}</span>
                      {isToday && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 uppercase">
                          Today
                        </span>
                      )}
                    </div>
                    <span className={`text-xs font-semibold ${
                      daySlots.length > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'
                    }`}>
                      {daySlots.length > 0 ? `${daySlots.length} Lecture(s)` : 'No Class'}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {daySlots.length === 0 ? (
                      <div className="py-8 text-center text-gray-400 text-xs italic">
                        {searchQuery ? 'No matching lectures.' : `No scheduled lectures for ${day}`}
                      </div>
                    ) : (
                      daySlots.map((slot, i) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433] text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-gray-400 text-xs font-mono">
                            <span className="flex items-center space-x-1.5">
                              <Clock className="w-3.5 h-3.5 text-blue-500" />
                              <span>{slot.startTime} - {slot.endTime}</span>
                            </span>
                            <span className="text-gray-700 dark:text-gray-300 font-semibold flex items-center space-x-1">
                              <MapPin className="w-3 h-3 text-gray-400" />
                              <span>{slot.roomNo || 'Room 101'}</span>
                            </span>
                          </div>
                          <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center space-x-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span className="truncate">
                              {slot.subjectId?.name
                                ? `${slot.subjectId.name} (${slot.subjectId.code})`
                                : slot.subjectName || 'Subject Lecture'}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center space-x-1.5">
                            <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            <span>{slot.teacherId?.userId?.name || slot.teacherName || 'Faculty Member'}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentTimetablePage;
