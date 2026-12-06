import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import { Bell, Calendar, Tag, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useBadge } from '../../context/BadgeContext';

const StudentNoticesPage = () => {
  const [notices, setNotices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { markNoticesSeen } = useBadge();

  useEffect(() => {
    const fetchNotices = async () => {
      try {
        const res = await api.get('/notices');
        if (res.data.success) {
          setNotices(res.data.data);
        }
      } catch (err) {
        toast.error('Failed to load notices');
      } finally {
        setIsLoading(false);
      }
    };
    fetchNotices();
    markNoticesSeen();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Notices & Circulars
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Important announcements, holiday notices, and semester academic circulars
        </p>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-10 text-gray-400 text-xs">Loading notices...</div>
        ) : notices.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-xs">No notices available.</div>
        ) : (
          notices.map((n) => (
            <div
              key={n._id}
              className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm"
            >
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
                <span className="text-[11px] text-gray-400 font-mono">
                  {new Date(n.publishDate).toLocaleDateString()}
                </span>
              </div>

              <h3 className="font-bold text-base text-gray-900 dark:text-white mb-2">
                {n.title}
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                {n.description}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StudentNoticesPage;
