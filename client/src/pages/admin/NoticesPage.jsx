import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import { Bell, Plus, Trash2, Tag, Calendar, User, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useBadge } from '../../context/BadgeContext';
import { useAuth } from '../../context/AuthContext';

const NoticesPage = () => {
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const [notices, setNotices] = useState([]);
  const [classes, setClasses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { markNoticesSeen, triggerNoticeAdded, triggerTrashAdded } = useBadge();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    targetAudience: 'All',
    category: 'General',
    priority: 'Normal'
  });

  const loadNotices = async () => {
    setIsLoading(true);
    try {
      const [nRes, cRes] = await Promise.all([
        api.get('/notices'),
        api.get('/classes')
      ]);
      if (nRes.data.success) setNotices(nRes.data.data);
      if (cRes.data.success) setClasses(cRes.data.data);
    } catch (err) {
      toast.error('Failed to load notices');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
    markNoticesSeen();
  }, []);

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    try {
      if (editingNotice) {
        const res = await api.put(`/notices/${editingNotice._id}`, formData);
        if (res.data.success) {
          toast.success('Notice updated successfully');
          setIsAddOpen(false);
          setEditingNotice(null);
          setFormData({
            title: '',
            description: '',
            targetAudience: 'All',
            category: 'General',
            priority: 'Normal'
          });
          loadNotices();
        }
      } else {
        const res = await api.post('/notices', formData);
        if (res.data.success) {
          toast.success('Notice published successfully');
          setIsAddOpen(false);
          setFormData({
            title: '',
            description: '',
            targetAudience: 'All',
            category: 'General',
            priority: 'Normal'
          });
          loadNotices();
          triggerNoticeAdded();
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save notice');
    }
  };

  const handleOpenEdit = (notice) => {
    setEditingNotice(notice);
    setFormData({
      title: notice.title || '',
      description: notice.description || '',
      targetAudience: notice.targetAudience || 'All',
      category: notice.category || 'General',
      priority: notice.priority || 'Normal'
    });
    setIsAddOpen(true);
  };

  const handleDeleteNotice = async (id) => {
    try {
      const res = await api.delete(`/notices/${id}`);
      if (res.data.success) {
        toast.success('Notice moved to Trash');
        loadNotices();
        triggerTrashAdded();
      }
    } catch (err) {
      toast.error('Failed to delete notice');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Notices & Announcements
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Broadcast official circulars, exam schedules, and institute announcements
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Notice</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-3 text-center py-10 text-gray-400 text-xs">Loading notices...</div>
        ) : notices.length === 0 ? (
          <div className="col-span-3 text-center py-10 text-gray-400 text-xs">No active notices.</div>
        ) : (
          notices.map((n) => (
            <div
              key={n._id}
              className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    n.priority === 'Urgent'
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      : n.priority === 'Important'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  }`}>
                    {n.priority} • {n.category}
                  </span>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEdit(n)}
                      title="Edit Notice"
                      className="p-1 text-gray-400 hover:text-blue-500"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteNotice(n._id)}
                        title="Move to Trash"
                        className="p-1 text-gray-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-2 leading-snug">
                  {n.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-4 line-clamp-3">
                  {n.description}
                </p>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-[11px] text-gray-400">
                <span>Audience: {n.targetAudience}</span>
                <span>{new Date(n.publishDate).toLocaleDateString()}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={isAddOpen}
        onClose={() => {
          setIsAddOpen(false);
          setEditingNotice(null);
        }}
        title={editingNotice ? 'Edit Notice' : 'Publish Notice'}
      >
        <form onSubmit={handleSaveNotice} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Notice Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="e.g. Semester Exam Timetable Announcement"
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Description / Content</label>
            <textarea
              rows="4"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              placeholder="Full announcement details..."
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Audience</label>
              <select
                value={formData.targetAudience}
                onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              >
                <option value="All">All Campus</option>
                <option value="Students">Students Only</option>
                <option value="Teachers">Teachers Only</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              >
                <option value="General">General</option>
                <option value="Academic">Academic</option>
                <option value="Exam">Exam</option>
                <option value="Holiday">Holiday</option>
                <option value="Fee">Fee</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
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
              {editingNotice ? 'Update Notice' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default NoticesPage;
