import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { BookOpen, Plus, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useBadge } from '../../context/BadgeContext';
import { useAuth } from '../../context/AuthContext';

const SubjectsPage = () => {
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const { triggerTrashAdded } = useBadge();
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    classId: '',
    teacherId: '',
    credits: 3
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [subRes, clsRes, tchRes] = await Promise.all([
        api.get('/subjects'),
        api.get('/classes'),
        api.get('/teachers')
      ]);

      if (subRes.data.success) setSubjects(subRes.data.data);
      if (clsRes.data.success) setClasses(clsRes.data.data);
      if (tchRes.data.success) setTeachers(tchRes.data.data);
    } catch (err) {
      toast.error('Failed to load subjects data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSubject = async (e) => {
    e.preventDefault();
    try {
      if (editingSubject) {
        const res = await api.put(`/subjects/${editingSubject._id}`, formData);
        if (res.data.success) {
          toast.success('Subject updated successfully');
          setIsAddOpen(false);
          setEditingSubject(null);
          setFormData({ name: '', code: '', classId: '', teacherId: '', credits: 3 });
          loadData();
        }
      } else {
        const res = await api.post('/subjects', formData);
        if (res.data.success) {
          toast.success('Subject created successfully');
          setIsAddOpen(false);
          setFormData({ name: '', code: '', classId: '', teacherId: '', credits: 3 });
          loadData();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save subject');
    }
  };

  const handleOpenEdit = (sub) => {
    setEditingSubject(sub);
    setFormData({
      name: sub.name || '',
      code: sub.code || '',
      classId: sub.classId?._id || sub.classId || '',
      teacherId: sub.teacherId?._id || sub.teacherId || '',
      credits: sub.credits || 3
    });
    setIsAddOpen(true);
  };

  const handleDeleteSubject = async () => {
    if (!selectedSubject) return;
    try {
      const res = await api.delete(`/subjects/${selectedSubject._id}`);
      if (res.data.success) {
        toast.success('Subject moved to Trash');
        setIsDeleteOpen(false);
        loadData();
        triggerTrashAdded();
      }
    } catch (err) {
      toast.error('Failed to delete subject');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Subject Management
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Manage curriculum courses, subject codes, and credit allocations
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingSubject(null);
              setFormData({
                name: '',
                code: '',
                classId: classes[0]?._id || '',
                teacherId: '',
                credits: 3
              });
              setIsAddOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm w-fit"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Subject</span>
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
              <tr>
                <th className="py-3.5 px-5">Subject Name</th>
                <th className="py-3.5 px-4">Subject Code</th>
                <th className="py-3.5 px-4">Assigned Class</th>
                <th className="py-3.5 px-4">Faculty Incharge</th>
                <th className="py-3.5 px-4">Credits</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-gray-400">Loading subjects...</td>
                </tr>
              ) : subjects.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-10 text-gray-400">No subjects configured.</td>
                </tr>
              ) : (
                subjects.map((sub) => (
                  <tr key={sub._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="py-3 px-5 font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
                      <BookOpen className="w-4 h-4 text-blue-500" />
                      <span>{sub.name}</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-gray-600 dark:text-gray-400">
                      {sub.code}
                    </td>
                    <td className="py-3 px-4 text-gray-700 dark:text-gray-300 font-medium">
                      {sub.classId?.name || 'Class'}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                      {sub.teacherId?.userId?.name || 'Assigned Faculty'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                      {sub.credits || 3} Credits
                    </td>
                    <td className="py-3 px-5 text-right space-x-1">
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(sub)}
                            title="Edit Subject"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-500/10 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSubject(sub);
                              setIsDeleteOpen(true);
                            }}
                            title="Move to Trash"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setEditingSubject(null);
        }}
        title={editingSubject ? 'Edit Subject' : 'Create New Subject'}
      >
        <form onSubmit={handleSaveSubject} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Subject Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Operating Systems"
              required
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Subject Code</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="BCA305"
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white uppercase"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Credits</label>
              <input
                type="number"
                min="1"
                max="6"
                value={formData.credits}
                onChange={(e) => setFormData({ ...formData, credits: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Target Class</label>
            <select
              value={formData.classId}
              onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
              required
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Faculty Incharge (Optional)</label>
            <select
              value={formData.teacherId}
              onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.userId?.name || t.employeeId}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => {
                setIsAddOpen(false);
                setEditingSubject(null);
              }}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold"
            >
              {editingSubject ? 'Update Subject' : 'Save Subject'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteSubject}
        title="Move Subject to Trash"
        message="Are you sure you want to move this subject to Trash?"
      />
    </div>
  );
};

export default SubjectsPage;
