import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useBadge } from '../../context/BadgeContext';
import { SwipeButton } from '@/components/ui/swipe-button';

const TrashPage = () => {
  const [trashItems, setTrashItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { markTrashSeen, checkBadges } = useBadge();

  const [selectedItem, setSelectedItem] = useState(null);
  const [isPermanentOpen, setIsPermanentOpen] = useState(false);

  const fetchTrash = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/trash');
      if (res.data.success) {
        setTrashItems(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load trash items');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrash();
    markTrashSeen();
  }, []);

  const handleRestore = async (item) => {
    try {
      const res = await api.post(`/trash/${item.module}/${item.id}/restore`);
      if (res.data.success) {
        toast.success(`${item.module} restored successfully`);
        fetchTrash();
        checkBadges();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to restore');
    }
  };

  const handleSwipePermanentDelete = async (item) => {
    try {
      const res = await api.delete(`/trash/${item.module}/${item.id}`);
      if (res.data.success) {
        toast.success(`${item.name || item.module} permanently deleted`);
        fetchTrash();
        checkBadges();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to permanently delete');
    }
  };

  const handlePermanentDelete = async () => {
    if (!selectedItem) return;
    try {
      const res = await api.delete(`/trash/${selectedItem.module}/${selectedItem.id}`);
      if (res.data.success) {
        toast.success(`${selectedItem.module} permanently deleted`);
        setIsPermanentOpen(false);
        setSelectedItem(null);
        fetchTrash();
        checkBadges();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to permanently delete');
    }
  };


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Recycle Bin / Trash
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Review soft-deleted records across all modules. Restore accidentally deleted items or purge them permanently.
        </p>
      </div>

      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
              <tr>
                <th className="py-3.5 px-5">Module</th>
                <th className="py-3.5 px-4">Entity Identifier</th>
                <th className="py-3.5 px-4">Metadata</th>
                <th className="py-3.5 px-4">Deleted At</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan="5" className="text-center py-10 text-gray-400">Loading trash records...</td>
                </tr>
              ) : trashItems.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-12 text-gray-400">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Trash2 className="w-8 h-8 opacity-40 text-gray-400" />
                      <span className="font-medium">Trash is empty. No deleted records found.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                trashItems.map((item) => (
                  <tr key={`${item.module}-${item.id}`} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="py-3 px-5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-700">
                        {item.module}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                      {item.name}
                    </td>
                    <td className="py-3 px-4 text-gray-500 dark:text-gray-400">
                      {item.detail}
                    </td>
                    <td className="py-3 px-4 text-gray-400 font-mono">
                      {new Date(item.deletedAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleRestore(item)}
                          className="h-8 px-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold transition-colors inline-flex items-center space-x-1.5 shrink-0"
                          title="Restore Record"
                        >
                          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                          <span>Restore</span>
                        </button>

                        <SwipeButton
                          text="Swipe to Delete"
                          gap={2}
                          className="h-8 w-[165px] rounded-xl border border-rose-500/30 bg-rose-500/10 hover:border-rose-500/50 dark:bg-rose-950/25 transition-all text-xs font-semibold shrink-0"
                          sliderClassName="bg-rose-600 hover:bg-rose-700 text-white dark:bg-rose-600 dark:text-white rounded-lg shadow-sm"
                          validatedClassName="w-[calc(100%-4px)] cursor-default bg-rose-600 opacity-100 dark:bg-rose-600 rounded-lg text-white"
                          icon={<Trash2 className="w-3.5 h-3.5 shrink-0 text-white" />}
                          validatedIcon={<Trash2 className="w-3.5 h-3.5 shrink-0 text-white animate-bounce" />}
                          onSwipeComplete={() => handleSwipePermanentDelete(item)}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isPermanentOpen}
        onClose={() => setIsPermanentOpen(false)}
        onConfirm={handlePermanentDelete}
        title="Permanently Delete Record"
        message={`Are you sure you want to permanently delete "${selectedItem?.name}" from ${selectedItem?.module}? This action CANNOT be undone and will be permanently logged.`}
        confirmText="Permanent Delete"
        isDanger={true}
      />
    </div>
  );
};

export default TrashPage;
