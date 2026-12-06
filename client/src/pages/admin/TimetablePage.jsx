import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import {
  Calendar,
  Plus,
  Clock,
  BookOpen,
  User,
  MapPin,
  Search,
  Edit2,
  Trash2,
  Filter,
  Layers
} from 'lucide-react';
import toast from 'react-hot-toast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TIME_PRESETS = [
  { start: '09:00 AM', end: '10:00 AM' },
  { start: '10:00 AM', end: '11:00 AM' },
  { start: '11:15 AM', end: '12:15 PM' },
  { start: '12:15 PM', end: '01:15 PM' },
  { start: '02:00 PM', end: '03:00 PM' },
  { start: '03:00 PM', end: '04:00 PM' }
];

const TimetablePage = () => {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('A');
  const [timetable, setTimetable] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [dayFilter, setDayFilter] = useState('All');

  // Add / Edit Slot Modal
  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [editingSlotIndex, setEditingSlotIndex] = useState(null); // index in timetable.slots
  const [slotForm, setSlotForm] = useState({
    day: 'Monday',
    startTime: '09:00 AM',
    endTime: '10:00 AM',
    subjectId: '',
    teacherId: '',
    roomNo: 'Room 101'
  });

  // Delete Timetable Confirm
  const [isDeleteTimetableOpen, setIsDeleteTimetableOpen] = useState(false);

  // Load initial metadata (Classes, Subjects, Teachers)
  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [clsRes, subRes, tchRes] = await Promise.all([
          api.get('/classes'),
          api.get('/subjects'),
          api.get('/teachers', { params: { limit: 100 } })
        ]);

        if (clsRes.data.success && clsRes.data.data.length > 0) {
          setClasses(clsRes.data.data);
          const firstClass = clsRes.data.data[0];
          setSelectedClass(firstClass._id);
          setSelectedSection(firstClass.sections?.[0]?.name || 'A');
        } else {
          setIsLoading(false);
        }
        if (subRes.data.success) setSubjects(subRes.data.data);
        if (tchRes.data.success) setTeachers(tchRes.data.data);
      } catch (err) {
        toast.error('Failed to load timetable metadata');
        setIsLoading(false);
      }
    };
    fetchMeta();
  }, []);

  // Fetch timetable when Class or Section changes
  const fetchTimetable = async () => {
    if (!selectedClass) return;
    setIsLoading(true);
    try {
      const res = await api.get('/timetable', {
        params: { classId: selectedClass, section: selectedSection }
      });
      if (res.data.success && res.data.data.length > 0) {
        setTimetable(res.data.data[0]);
      } else {
        setTimetable(null);
      }
    } catch (err) {
      toast.error('Failed to load timetable');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetable();
  }, [selectedClass, selectedSection]);

  const currentClassObj = useMemo(
    () => classes.find((c) => c._id === selectedClass),
    [classes, selectedClass]
  );

  const availableSections = useMemo(() => {
    if (currentClassObj?.sections?.length > 0) {
      return currentClassObj.sections.map((s) => s.name);
    }
    return ['A', 'B'];
  }, [currentClassObj]);

  // Filter subjects for selected class (with fallback to all subjects if none assigned)
  const classSubjects = useMemo(() => {
    const matched = subjects.filter((s) => {
      const sClassId = s.classId?._id || s.classId;
      return sClassId === selectedClass;
    });
    return matched.length > 0 ? matched : subjects;
  }, [subjects, selectedClass]);

  const handleClassChange = (newClassId) => {
    setSelectedClass(newClassId);
    const cls = classes.find((c) => c._id === newClassId);
    setSelectedSection(cls?.sections?.[0]?.name || 'A');
  };

  const openAddModal = (defaultDay = 'Monday') => {
    setEditingSlotIndex(null);
    setSlotForm({
      day: defaultDay,
      startTime: '09:00 AM',
      endTime: '10:00 AM',
      subjectId: classSubjects[0]?._id || '',
      teacherId: teachers[0]?._id || '',
      roomNo: 'Room 101'
    });
    setIsSlotModalOpen(true);
  };

  const openEditModal = (slot, originalIndex) => {
    setEditingSlotIndex(originalIndex);
    setSlotForm({
      day: slot.day || 'Monday',
      startTime: slot.startTime || '09:00 AM',
      endTime: slot.endTime || '10:00 AM',
      subjectId: slot.subjectId?._id || slot.subjectId || '',
      teacherId: slot.teacherId?._id || slot.teacherId || '',
      roomNo: slot.roomNo || 'Room 101'
    });
    setIsSlotModalOpen(true);
  };

  const persistSlots = async (updatedSlots, successMsg) => {
    setIsSaving(true);
    try {
      // Normalize slots payload so ObjectIds are plain strings
      const payloadSlots = updatedSlots.map((s) => ({
        day: s.day,
        startTime: s.startTime,
        endTime: s.endTime,
        subjectId: s.subjectId?._id || s.subjectId,
        subjectName: s.subjectName,
        teacherId: s.teacherId?._id || s.teacherId || null,
        teacherName: s.teacherName,
        roomNo: s.roomNo || 'Room 101'
      }));

      const res = await api.post('/timetable', {
        classId: selectedClass,
        section: selectedSection,
        slots: payloadSlots
      });

      if (res.data.success) {
        setTimetable(res.data.data);
        toast.success(successMsg);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save timetable');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    if (!slotForm.subjectId) {
      toast.error('Please select a subject');
      return;
    }

    const existingSlots = timetable?.slots ? [...timetable.slots] : [];
    const selectedSub = subjects.find((s) => s._id === slotForm.subjectId);
    const selectedTch = teachers.find((t) => t._id === slotForm.teacherId);

    const newSlotData = {
      day: slotForm.day,
      startTime: slotForm.startTime.trim(),
      endTime: slotForm.endTime.trim(),
      subjectId: slotForm.subjectId,
      subjectName: selectedSub ? `${selectedSub.name} (${selectedSub.code})` : 'Subject',
      teacherId: slotForm.teacherId || null,
      teacherName: selectedTch?.userId?.name || 'Assigned Faculty',
      roomNo: slotForm.roomNo.trim() || 'Room 101'
    };

    if (editingSlotIndex !== null) {
      existingSlots[editingSlotIndex] = newSlotData;
    } else {
      existingSlots.push(newSlotData);
    }

    await persistSlots(
      existingSlots,
      editingSlotIndex !== null ? 'Lecture slot updated' : 'Lecture slot added'
    );
    setIsSlotModalOpen(false);
  };

  const handleDeleteSlot = async (originalIndex) => {
    if (!timetable?.slots) return;
    const updated = timetable.slots.filter((_, idx) => idx !== originalIndex);
    await persistSlots(updated, 'Lecture slot removed');
  };

  const handleDeleteTimetable = async () => {
    if (!timetable?._id) return;
    try {
      const res = await api.delete(`/timetable/${timetable._id}`);
      if (res.data.success) {
        toast.success('Timetable deleted successfully');
        setTimetable(null);
        setIsDeleteTimetableOpen(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete timetable');
    }
  };

  const rawSlots = timetable?.slots || [];

  // Search & Day Filter
  const visibleDays = dayFilter === 'All' ? DAYS : DAYS.filter((d) => d === dayFilter);

  const matchesSearch = (slot) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const subName = (slot.subjectId?.name || slot.subjectName || '').toLowerCase();
    const subCode = (slot.subjectId?.code || '').toLowerCase();
    const tchName = (slot.teacherId?.userId?.name || slot.teacherName || '').toLowerCase();
    const room = (slot.roomNo || '').toLowerCase();
    return subName.includes(q) || subCode.includes(q) || tchName.includes(q) || room.includes(q);
  };

  const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Class Timetable & Schedule
          </h1>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Create, edit, and manage weekly lecture schedules per class and section
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {timetable && (
            <button
              type="button"
              onClick={() => setIsDeleteTimetableOpen(true)}
              className="px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-xs font-semibold transition-colors flex items-center space-x-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Timetable</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openAddModal(dayFilter !== 'All' ? dayFilter : 'Monday')}
            disabled={!selectedClass}
            className="px-4 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm disabled:opacity-40"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lecture Slot</span>
          </button>
        </div>
      </div>

      {/* Filters & Controls Bar */}
      <div className="p-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Class Selector */}
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-gray-400" />
            <select
              value={selectedClass}
              onChange={(e) => handleClassChange(e.target.value)}
              className="px-3.5 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white font-semibold focus:outline-none"
            >
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Section Selector */}
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3.5 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white font-semibold focus:outline-none"
          >
            {availableSections.map((sec) => (
              <option key={sec} value={sec}>
                Section {sec}
              </option>
            ))}
          </select>

          {/* Day Filter */}
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
              className="px-3.5 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 font-medium focus:outline-none"
            >
              <option value="All">All Days</option>
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search subject, teacher, or room..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
            />
          </div>
        </div>

        {/* Summary Pill */}
        <div className="px-3.5 py-1.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold w-fit shrink-0">
          {rawSlots.length} Total Lecture{rawSlots.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Timetable Weekly Grid */}
      {isLoading ? (
        <div className="text-center py-16 text-sm text-gray-400">Loading class timetable...</div>
      ) : rawSlots.length === 0 ? (
        <div className="p-10 text-center bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl shadow-sm">
          <Calendar className="w-10 h-10 text-gray-400 mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            No Timetable Configured for {currentClassObj?.name || 'Class'} (Section {selectedSection})
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">
            Start building the weekly lecture schedule by adding the first subject period. Students in this course will see updates automatically.
          </p>
          <button
            type="button"
            onClick={() => openAddModal('Monday')}
            className="mt-5 px-5 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Lecture Slot</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleDays.map((day) => {
            const daySlotsWithIndex = rawSlots
              .map((slot, idx) => ({ slot, originalIndex: idx }))
              .filter(({ slot }) => slot.day === day && matchesSearch(slot));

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

                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-gray-400">
                        {daySlotsWithIndex.length} {daySlotsWithIndex.length === 1 ? 'Lecture' : 'Lectures'}
                      </span>
                      <button
                        type="button"
                        onClick={() => openAddModal(day)}
                        title={`Add lecture on ${day}`}
                        className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {daySlotsWithIndex.length === 0 ? (
                      <div className="py-8 text-center text-gray-400 text-xs italic">
                        {searchQuery ? 'No matching lectures.' : `No lectures scheduled for ${day}.`}
                      </div>
                    ) : (
                      daySlotsWithIndex.map(({ slot, originalIndex }) => (
                        <div
                          key={originalIndex}
                          className="group p-3.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433] hover:border-gray-300 dark:hover:border-gray-700 transition-colors space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center space-x-1.5 text-gray-500 dark:text-gray-400 font-mono">
                              <Clock className="w-3.5 h-3.5 text-blue-500" />
                              <span>{slot.startTime} - {slot.endTime}</span>
                            </span>

                            <div className="flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(slot, originalIndex)}
                                title="Edit Lecture"
                                className="p-1 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-500/10 transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSlot(originalIndex)}
                                title="Delete Lecture"
                                className="p-1 rounded-md text-gray-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="font-bold text-sm text-gray-900 dark:text-white flex items-center space-x-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span className="truncate">
                              {slot.subjectId?.name
                                ? `${slot.subjectId.name} (${slot.subjectId.code})`
                                : slot.subjectName || 'Subject Lecture'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-0.5">
                            <span className="flex items-center space-x-1 truncate">
                              <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="truncate">
                                {slot.teacherId?.userId?.name || slot.teacherName || 'Assigned Faculty'}
                              </span>
                            </span>
                            <span className="flex items-center space-x-1 font-semibold text-gray-700 dark:text-gray-300 shrink-0 ml-2">
                              <MapPin className="w-3 h-3 text-gray-400" />
                              <span>{slot.roomNo || 'Room 101'}</span>
                            </span>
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

      {/* Add / Edit Lecture Slot Modal */}
      <Modal
        isOpen={isSlotModalOpen}
        onClose={() => setIsSlotModalOpen(false)}
        title={editingSlotIndex !== null ? 'Edit Lecture Slot' : 'Add Lecture Slot'}
      >
        <form onSubmit={handleSaveSlot} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Day</label>
              <select
                value={slotForm.day}
                onChange={(e) => setSlotForm({ ...slotForm, day: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Room No</label>
              <input
                type="text"
                value={slotForm.roomNo}
                onChange={(e) => setSlotForm({ ...slotForm, roomNo: e.target.value })}
                required
                placeholder="e.g. Room 101 / Lab 2"
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Time Slot Presets */}
          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Quick Time Presets
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TIME_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlotForm({ ...slotForm, startTime: p.start, endTime: p.end })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                    slotForm.startTime === p.start && slotForm.endTime === p.end
                      ? 'bg-black text-white dark:bg-white dark:text-black border-transparent font-bold'
                      : 'bg-gray-50 dark:bg-[#11141D] border-gray-200 dark:border-[#1F2433] text-gray-600 dark:text-gray-300 hover:border-gray-400'
                  }`}
                >
                  {p.start} - {p.end}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Start Time</label>
              <input
                type="text"
                value={slotForm.startTime}
                onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                required
                placeholder="09:00 AM"
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">End Time</label>
              <input
                type="text"
                value={slotForm.endTime}
                onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                required
                placeholder="10:00 AM"
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Subject</label>
            <select
              value={slotForm.subjectId}
              onChange={(e) => setSlotForm({ ...slotForm, subjectId: e.target.value })}
              required
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            >
              <option value="">Select Subject</option>
              {classSubjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.name} ({sub.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Faculty / Teacher</label>
            <select
              value={slotForm.teacherId}
              onChange={(e) => setSlotForm({ ...slotForm, teacherId: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            >
              <option value="">Select Teacher</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.userId?.name || t.employeeId} {t.specialization ? `— ${t.specialization}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-gray-100 dark:border-[#1F2433]">
            <button
              type="button"
              onClick={() => setIsSlotModalOpen(false)}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-bold hover:opacity-90 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : editingSlotIndex !== null ? 'Update Lecture' : 'Add Lecture'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Entire Timetable Confirm */}
      <ConfirmDialog
        isOpen={isDeleteTimetableOpen}
        onClose={() => setIsDeleteTimetableOpen(false)}
        onConfirm={handleDeleteTimetable}
        title="Delete Class Timetable"
        message={`Are you sure you want to delete the entire timetable for ${currentClassObj?.name || 'this class'} (Section ${selectedSection})?`}
        confirmText="Delete Timetable"
        isDanger={true}
      />
    </div>
  );
};

export default TimetablePage;
