import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { Layers, Plus, Users, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useBadge } from '../../context/BadgeContext';
import { useAuth } from '../../context/AuthContext';

const ClassesPage = () => {
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const { triggerTrashAdded } = useBadge();
  const [classes, setClasses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sectionCount: 2,
    courseFee: 30000
  });

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/classes');
      if (res.data.success) {
        setClasses(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load classes');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const handleSaveClass = async (e) => {
    e.preventDefault();
    try {
      const sections = [];
      const sectionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
      for (let i = 0; i < (Number(formData.sectionCount) || 2); i++) {
        sections.push({ name: sectionLetters[i] || `Sec-${i+1}`, capacity: 60 });
      }

      if (editingClass) {
        const res = await api.put(`/classes/${editingClass._id}`, {
          name: formData.name,
          description: formData.description,
          courseFee: Number(formData.courseFee) || 30000,
          sections
        });
        if (res.data.success) {
          toast.success('Class updated successfully');
          setIsAddOpen(false);
          setEditingClass(null);
          setFormData({ name: '', description: '', sectionCount: 2, courseFee: 30000 });
          fetchClasses();
        }
      } else {
        const res = await api.post('/classes', {
          name: formData.name,
          description: formData.description,
          courseFee: Number(formData.courseFee) || 30000,
          sections
        });

        if (res.data.success) {
          toast.success('Class created successfully');
          setIsAddOpen(false);
          setFormData({ name: '', description: '', sectionCount: 2, courseFee: 30000 });
          fetchClasses();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save class');
    }
  };

  const handleOpenEdit = (cls) => {
    setEditingClass(cls);
    setFormData({
      name: cls.name || '',
      description: cls.description || '',
      sectionCount: cls.sections?.length || 2,
      courseFee: cls.courseFee || 30000
    });
    setIsAddOpen(true);
  };

  const handleDeleteClass = async () => {
    if (!selectedClass) return;
    try {
      const res = await api.delete(`/classes/${selectedClass._id}`);
      if (res.data.success) {
        toast.success('Class moved to Trash');
        setIsDeleteOpen(false);
        fetchClasses();
        triggerTrashAdded();
      }
    } catch (err) {
      toast.error('Failed to delete class');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Classes & Sections
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Configure academic courses, sections, and classroom capacities
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingClass(null);
              setFormData({ name: '', description: '', sectionCount: 2 });
              setIsAddOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm w-fit"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Class</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-3 text-center py-10 text-gray-400 text-xs">Loading classes...</div>
        ) : (
          classes.map((cls) => (
            <div
              key={cls._id}
              className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white">{cls.name}</h3>
                      <span className="text-[11px] text-gray-400">
                        {cls.sections?.length || 1} Section(s)
                      </span>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleOpenEdit(cls)}
                        title="Edit Class"
                        className="p-1 text-gray-400 hover:text-blue-500"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedClass(cls);
                          setIsDeleteOpen(true);
                        }}
                        title="Move to Trash"
                        className="p-1 text-gray-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 line-clamp-2">
                  {cls.description || 'Academic curriculum and lecture sections.'}
                </p>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-gray-600 dark:text-gray-300">
                    <span>Enrolled Students</span>
                    <span className="font-bold text-gray-900 dark:text-white flex items-center space-x-1">
                      <Users className="w-3.5 h-3.5 text-blue-500" />
                      <span>{cls.studentCount ?? 0}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600 dark:text-gray-300">
                    <span>Course Fee (Per Sem)</span>
                    <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      ₹ {(cls.courseFee || 30000).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center gap-1.5 flex-wrap">
                {cls.sections?.map((sec, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-[10px] font-mono text-gray-700 dark:text-gray-300"
                  >
                    Section {sec.name} (Cap: {sec.capacity})
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setEditingClass(null);
        }}
        title={editingClass ? 'Edit Class / Course' : 'Create New Class'}
      >
        <form onSubmit={handleSaveClass} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Class / Course Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. BCA 4th Sem or Class 11"
              required
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Number of Sections</label>
              <input
                type="number"
                min="1"
                max="6"
                value={formData.sectionCount}
                onChange={(e) => setFormData({ ...formData, sectionCount: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Course Fee (₹ / Sem)</label>
              <input
                type="number"
                min="0"
                value={formData.courseFee}
                onChange={(e) => setFormData({ ...formData, courseFee: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Description</label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief course description"
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold"
            >
              {editingClass ? 'Update Class' : 'Save Class'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteClass}
        title="Move Class to Trash"
        message="Are you sure? Soft-deleting this class will move it to Trash."
      />
    </div>
  );
};

export default ClassesPage;
