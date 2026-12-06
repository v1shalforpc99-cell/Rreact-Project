import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import { FileText, Plus, Calendar, Clock, Trash2, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useBadge } from '../../context/BadgeContext';
import { useAuth } from '../../context/AuthContext';

const ExamsPage = () => {
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const { triggerTrashAdded } = useBadge();
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    classId: '',
    term: 'Semester Final',
    startDate: '',
    endDate: ''
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [examRes, clsRes, subRes] = await Promise.all([
        api.get('/exams'),
        api.get('/classes'),
        api.get('/subjects')
      ]);

      if (examRes.data.success) setExams(examRes.data.data);
      if (clsRes.data.success) setClasses(clsRes.data.data);
      if (subRes.data.success) setSubjects(subRes.data.data);
    } catch (err) {
      toast.error('Failed to load exam data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveExam = async (e) => {
    e.preventDefault();
    try {
      const classSubjects = subjects.filter((s) => s.classId?._id === formData.classId || s.classId === formData.classId);
      const examSubjects = classSubjects.map((s) => ({
        subjectId: s._id,
        subjectName: s.name,
        date: new Date(formData.startDate),
        startTime: '10:00 AM',
        endTime: '12:00 PM',
        roomNo: 'Exam Hall 1'
      }));

      if (editingExam) {
        const res = await api.put(`/exams/${editingExam._id}`, {
          ...formData,
          subjects: editingExam.subjects?.length > 0 ? editingExam.subjects : examSubjects
        });
        if (res.data.success) {
          toast.success('Exam schedule updated');
          setIsAddOpen(false);
          setEditingExam(null);
          loadData();
        }
      } else {
        const res = await api.post('/exams', {
          ...formData,
          subjects: examSubjects
        });

        if (res.data.success) {
          toast.success('Exam schedule created');
          setIsAddOpen(false);
          loadData();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save exam');
    }
  };

  const handleOpenEdit = (exam) => {
    setEditingExam(exam);
    setFormData({
      name: exam.name || '',
      classId: exam.classId?._id || exam.classId || '',
      term: exam.term || 'Semester Final',
      startDate: exam.startDate ? new Date(exam.startDate).toISOString().split('T')[0] : '',
      endDate: exam.endDate ? new Date(exam.endDate).toISOString().split('T')[0] : ''
    });
    setIsAddOpen(true);
  };

  const handleDeleteExam = async (id) => {
    try {
      const res = await api.delete(`/exams/${id}`);
      if (res.data.success) {
        toast.success('Exam moved to Trash');
        loadData();
        triggerTrashAdded();
      }
    } catch (err) {
      toast.error('Failed to delete exam');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Examinations & Schedules
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Plan exam cycles, dates, subject schedules, and grading standards
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingExam(null);
              setFormData({
                name: '',
                classId: classes[0]?._id || '',
                term: 'Semester Final',
                startDate: '',
                endDate: ''
              });
              setIsAddOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm w-fit"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Exam Schedule</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {isLoading ? (
          <div className="col-span-2 text-center py-10 text-gray-400 text-xs">Loading exam schedules...</div>
        ) : exams.length === 0 ? (
          <div className="col-span-2 text-center py-10 text-gray-400 text-xs">No exams scheduled.</div>
        ) : (
          exams.map((exam) => (
            <div
              key={exam._id}
              className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900 dark:text-white">{exam.name}</h3>
                    <span className="text-[11px] text-gray-400 font-medium">{exam.classId?.name} • {exam.term}</span>
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEdit(exam)}
                      title="Edit Exam"
                      className="p-1 text-gray-400 hover:text-blue-500"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteExam(exam._id)}
                      title="Move to Trash"
                      className="p-1 text-gray-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 mt-4 text-xs">
                <div className="font-semibold text-gray-700 dark:text-gray-300">Papers & Timings:</div>
                {exam.subjects?.map((sub, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]"
                  >
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white">{sub.subjectName}</span>
                      <div className="text-[10px] text-gray-400 font-mono">{sub.startTime} - {sub.endTime} • {sub.roomNo}</div>
                    </div>
                    <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400">
                      {new Date(sub.date).toLocaleDateString()}
                    </span>
                  </div>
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
          setEditingExam(null);
        }}
        title={editingExam ? 'Edit Exam Schedule' : 'Create Exam Schedule'}
      >
        <form onSubmit={handleSaveExam} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Exam Title</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. BCA 3rd Sem Mid-Term Examination"
              required
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Target Class</label>
              <select
                value={formData.classId}
                onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              >
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Term</label>
              <input
                type="text"
                value={formData.term}
                onChange={(e) => setFormData({ ...formData, term: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">End Date</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => {
                setIsAddOpen(false);
                setEditingExam(null);
              }}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold"
            >
              {editingExam ? 'Update Schedule' : 'Save Schedule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ExamsPage;
