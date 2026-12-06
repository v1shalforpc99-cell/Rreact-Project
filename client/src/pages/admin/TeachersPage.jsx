import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatusBadge from '../../components/common/StatusBadge';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  GraduationCap,
  Phone,
  Mail,
  BookOpen,
  Layers,
  Calendar,
  Clock,
  MapPin,
  Eye,
  Award
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useBadge } from '../../context/BadgeContext';

const TeachersPage = () => {
  const { triggerTrashAdded } = useBadge();
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [timetables, setTimetables] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState('');

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  const initialForm = {
    name: '',
    email: '',
    employeeId: '',
    specialization: '',
    phone: '',
    qualification: 'M.Sc, M.Tech',
    assignedClasses: [],
    subjectIds: []
  };
  const [formData, setFormData] = useState(initialForm);

  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      const [tchRes, clsRes, subRes, ttRes] = await Promise.all([
        api.get('/teachers', { params: { search: search || undefined, limit: 100 } }),
        api.get('/classes'),
        api.get('/subjects'),
        api.get('/timetable')
      ]);
      if (tchRes.data.success) setTeachers(tchRes.data.data);
      if (clsRes.data.success) setClasses(clsRes.data.data);
      if (subRes.data.success) setSubjects(subRes.data.data);
      if (ttRes.data.success) setTimetables(ttRes.data.data);
    } catch (err) {
      toast.error('Failed to load teachers');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAllData();
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  const departments = useMemo(() => {
    const set = new Set();
    teachers.forEach((t) => {
      if (t.specialization) set.add(t.specialization.trim());
    });
    return Array.from(set);
  }, [teachers]);

  const filteredTeachers = useMemo(() => {
    return teachers.filter((t) => {
      if (selectedClassFilter) {
        const hasClass = (t.assignedClasses || []).some(
          (c) => (c._id || c) === selectedClassFilter
        );
        if (!hasClass) return false;
      }
      if (selectedDeptFilter) {
        if ((t.specialization || '').trim() !== selectedDeptFilter) return false;
      }
      return true;
    });
  }, [teachers, selectedClassFilter, selectedDeptFilter]);

  const openAddModal = () => {
    setEditingTeacher(null);
    setFormData(initialForm);
    setIsFormModalOpen(true);
  };

  const openEditModal = (teacher, e) => {
    e?.stopPropagation();
    setEditingTeacher(teacher);
    setFormData({
      name: teacher.userId?.name || '',
      email: teacher.userId?.email || '',
      employeeId: teacher.employeeId || '',
      specialization: teacher.specialization || '',
      phone: teacher.phone || teacher.userId?.phone || '',
      qualification: teacher.qualification || 'M.Sc, M.Tech',
      assignedClasses: (teacher.assignedClasses || []).map((c) => c._id || c),
      subjectIds: (teacher.subjectIds || []).map((s) => s._id || s)
    });
    setIsFormModalOpen(true);
  };

  const openDetailsModal = (teacher) => {
    setSelectedTeacher(teacher);
    setIsDetailsOpen(true);
  };

  const toggleSelection = (field, id) => {
    setFormData((prev) => {
      const current = prev[field] || [];
      const exists = current.includes(id);
      return {
        ...prev,
        [field]: exists ? current.filter((item) => item !== id) : [...current, id]
      };
    });
  };

  const handleSaveTeacher = async (e) => {
    e.preventDefault();
    try {
      if (editingTeacher) {
        const res = await api.put(`/teachers/${editingTeacher._id}`, formData);
        if (res.data.success) {
          toast.success('Teacher updated successfully');
          setIsFormModalOpen(false);
          setEditingTeacher(null);
          fetchAllData();
        }
      } else {
        const res = await api.post('/teachers', formData);
        if (res.data.success) {
          toast.success('Teacher added successfully');
          setIsFormModalOpen(false);
          setFormData(initialForm);
          fetchAllData();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save teacher');
    }
  };

  const handleDeleteTeacher = async () => {
    if (!selectedTeacher) return;
    try {
      const res = await api.delete(`/teachers/${selectedTeacher._id}`);
      if (res.data.success) {
        toast.success('Teacher moved to Trash');
        setIsDeleteOpen(false);
        fetchAllData();
        triggerTrashAdded();
      }
    } catch (err) {
      toast.error('Failed to delete teacher');
    }
  };

  // Compute timetable slots for the selected teacher in Details Modal
  const teacherTimetableSlots = useMemo(() => {
    if (!selectedTeacher) return [];
    const slots = [];
    const tId = selectedTeacher._id;
    const tName = (selectedTeacher.userId?.name || '').toLowerCase();

    timetables.forEach((tt) => {
      (tt.slots || []).forEach((s) => {
        const slotTchId = s.teacherId?._id || s.teacherId;
        const slotTchName = (s.teacherId?.userId?.name || s.teacherName || '').toLowerCase();
        if (slotTchId === tId || (tName && slotTchName === tName)) {
          slots.push({
            ...s,
            className: tt.classId?.name || 'Class',
            section: tt.section || 'A'
          });
        }
      });
    });
    return slots;
  }, [selectedTeacher, timetables]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Teacher & Staff Directory
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Manage faculty members, class assignments, subjects, and lecture schedules
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Teacher</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="p-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by faculty name, ID, or department..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedClassFilter}
            onChange={(e) => setSelectedClassFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedDeptFilter}
            onChange={(e) => setSelectedDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Teacher Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-3 text-center py-10 text-gray-400 text-xs">Loading faculty...</div>
        ) : filteredTeachers.length === 0 ? (
          <div className="col-span-3 text-center py-10 text-gray-400 text-xs">No teachers found matching your filters.</div>
        ) : (
          filteredTeachers.map((t) => {
            const isActive = t.userId?.isActive !== false;
            return (
              <div
                key={t._id}
                onClick={() => openDetailsModal(t)}
                className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] hover:border-blue-400 dark:hover:border-blue-500/50 rounded-2xl p-5 shadow-sm flex flex-col justify-between transition-all cursor-pointer group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-3 min-w-0">
                      <img
                        src={t.userId?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
                        alt={t.userId?.name}
                        className="w-12 h-12 rounded-xl object-cover border border-gray-200 dark:border-gray-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {t.userId?.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                            {t.employeeId}
                          </span>
                          <StatusBadge status={isActive ? 'Active' : 'Inactive'} />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openDetailsModal(t)}
                        title="View Details"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-500/10 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => openEditModal(t, e)}
                        title="Edit Teacher"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTeacher(t);
                          setIsDeleteOpen(true);
                        }}
                        title="Move to Trash"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 text-xs">
                    <div className="text-gray-700 dark:text-gray-200 font-semibold">
                      {t.specialization || 'General Faculty'}
                    </div>
                    <div className="flex items-center text-gray-400 space-x-2">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{t.userId?.email}</span>
                    </div>
                    <div className="flex items-center text-gray-400 space-x-2">
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.phone || t.userId?.phone || 'Not provided'}</span>
                    </div>
                  </div>
                </div>

                {/* Assigned Classes & Subjects Tags */}
                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {t.assignedClasses?.length > 0 ? (
                      t.assignedClasses.slice(0, 3).map((cls) => (
                        <span
                          key={cls._id || cls}
                          className="px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-semibold"
                        >
                          {cls.name || 'Class'}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-gray-400 italic">No classes assigned</span>
                    )}
                    {t.assignedClasses?.length > 3 && (
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-500 text-[10px] font-semibold">
                        +{t.assignedClasses.length - 3} more
                      </span>
                    )}
                  </div>

                  {t.subjectIds?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {t.subjectIds.slice(0, 3).map((sub) => (
                        <span
                          key={sub._id || sub}
                          className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[10px] font-semibold"
                        >
                          {sub.name || 'Subject'}
                        </span>
                      ))}
                      {t.subjectIds.length > 3 && (
                        <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-500 text-[10px] font-semibold">
                          +{t.subjectIds.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Teacher Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingTeacher(null);
        }}
        title={editingTeacher ? 'Edit Teacher Profile' : 'Add New Teacher'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveTeacher} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Employee ID</label>
              <input
                type="text"
                value={formData.employeeId}
                onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                required
                placeholder="TCH-005"
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Department / Specialization</label>
              <input
                type="text"
                value={formData.specialization}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                placeholder="e.g. Computer Science"
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Qualification</label>
              <input
                type="text"
                value={formData.qualification}
                onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                placeholder="e.g. Ph.D, M.Tech"
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>

          {/* Assigned Classes Checkboxes */}
          <div>
            <label className="block font-medium mb-1.5">Assigned Classes</label>
            <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] max-h-28 overflow-y-auto">
              {classes.map((cls) => {
                const selected = formData.assignedClasses.includes(cls._id);
                return (
                  <button
                    key={cls._id}
                    type="button"
                    onClick={() => toggleSelection('assignedClasses', cls._id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-[#161A26] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    {cls.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assigned Subjects Checkboxes */}
          <div>
            <label className="block font-medium mb-1.5">Assigned Subjects</label>
            <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] max-h-28 overflow-y-auto">
              {subjects.map((sub) => {
                const selected = formData.subjectIds.includes(sub._id);
                return (
                  <button
                    key={sub._id}
                    type="button"
                    onClick={() => toggleSelection('subjectIds', sub._id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-white dark:bg-[#161A26] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    {sub.name} ({sub.code})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-gray-100 dark:border-[#1F2433]">
            <button
              type="button"
              onClick={() => {
                setIsFormModalOpen(false);
                setEditingTeacher(null);
              }}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold"
            >
              {editingTeacher ? 'Update Teacher' : 'Save Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Teacher Details Modal */}
      <Modal
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        title="Faculty Profile & Assignments"
        maxWidth="max-w-2xl"
      >
        {selectedTeacher && (
          <div className="space-y-5 text-xs sm:text-sm">
            <div className="flex items-center space-x-4 pb-4 border-b border-gray-100 dark:border-gray-800">
              <img
                src={selectedTeacher.userId?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'}
                alt={selectedTeacher.userId?.name}
                className="w-16 h-16 rounded-2xl object-cover border border-gray-200 dark:border-gray-700"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
                    {selectedTeacher.userId?.name}
                  </h3>
                  <StatusBadge status={selectedTeacher.userId?.isActive !== false ? 'Active' : 'Inactive'} />
                </div>
                <div className="text-xs text-blue-600 dark:text-blue-400 font-mono font-semibold mt-0.5">
                  ID: {selectedTeacher.employeeId} • {selectedTeacher.qualification || 'Faculty'}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Department: {selectedTeacher.specialization || 'General'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
              <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <Mail className="w-4 h-4 text-gray-400" />
                <span>{selectedTeacher.userId?.email}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <Phone className="w-4 h-4 text-gray-400" />
                <span>{selectedTeacher.phone || selectedTeacher.userId?.phone || 'Not provided'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-500" /> Assigned Classes
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTeacher.assignedClasses?.length > 0 ? (
                    selectedTeacher.assignedClasses.map((c) => (
                      <span
                        key={c._id || c}
                        className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-semibold"
                      >
                        {c.name}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-400 italic">No classes assigned</span>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-purple-500" /> Assigned Subjects
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTeacher.subjectIds?.length > 0 ? (
                    selectedTeacher.subjectIds.map((s) => (
                      <span
                        key={s._id || s}
                        className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-semibold"
                      >
                        {s.name} ({s.code})
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-400 italic">No subjects assigned</span>
                  )}
                </div>
              </div>
            </div>

            {/* Timetable Slots */}
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-500" /> Weekly Timetable Slots ({teacherTimetableSlots.length})
              </h4>
              {teacherTimetableSlots.length === 0 ? (
                <div className="p-4 rounded-xl bg-gray-50 dark:bg-[#11141D] text-xs text-gray-400 text-center">
                  No timetable slots assigned to this teacher yet.
                </div>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {teacherTimetableSlots.map((slot, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433] text-xs"
                    >
                      <div>
                        <span className="font-bold text-gray-900 dark:text-white">{slot.day}</span>
                        <span className="text-gray-400 mx-1.5">•</span>
                        <span className="font-mono text-blue-600 dark:text-blue-400">
                          {slot.startTime} - {slot.endTime}
                        </span>
                        <div className="text-gray-600 dark:text-gray-300 mt-0.5">
                          {slot.subjectId?.name || slot.subjectName} — {slot.className} (Sec {slot.section})
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#161A26] border border-gray-200 dark:border-gray-700 font-semibold text-gray-700 dark:text-gray-300">
                        {slot.roomNo || 'Room 101'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
              <button
                type="button"
                onClick={() => {
                  setIsDetailsOpen(false);
                  openEditModal(selectedTeacher);
                }}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteTeacher}
        title="Move Teacher to Trash"
        message={`Are you sure you want to remove ${selectedTeacher?.userId?.name}?`}
        confirmText="Move to Trash"
        isDanger={true}
      />
    </div>
  );
};

export default TeachersPage;
