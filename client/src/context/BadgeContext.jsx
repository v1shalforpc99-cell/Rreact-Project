import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axiosClient';
import { useAuth } from './AuthContext';

const BadgeContext = createContext();

export const BadgeProvider = ({ children }) => {
  const { isAuthenticated, role } = useAuth();

  const [hasNewTrash, setHasNewTrash] = useState(false);
  const [trashCount, setTrashCount] = useState(0);

  const [hasUnseenNotices, setHasUnseenNotices] = useState(false);
  const [unreadNoticesCount, setUnreadNoticesCount] = useState(0);

  const checkBadges = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      // 1. Check Notices
      const noticeRes = await api.get('/notices');
      if (noticeRes.data.success && Array.isArray(noticeRes.data.data)) {
        const notices = noticeRes.data.data;
        const lastSeenNoticeTime = localStorage.getItem('asms_last_seen_notice');

        if (!lastSeenNoticeTime) {
          // Never visited notices page before -> show dot if there are any notices
          if (notices.length > 0) {
            setHasUnseenNotices(true);
            setUnreadNoticesCount(notices.length);
          } else {
            setHasUnseenNotices(false);
            setUnreadNoticesCount(0);
          }
        } else {
          const lastSeenDate = new Date(lastSeenNoticeTime);
          const unseen = notices.filter((n) => new Date(n.publishDate || n.createdAt) > lastSeenDate);
          setHasUnseenNotices(unseen.length > 0);
          setUnreadNoticesCount(unseen.length);
        }
      }

      // 2. Check Trash (Admin only)
      if (role === 'admin') {
        const trashRes = await api.get('/trash');
        if (trashRes.data.success && Array.isArray(trashRes.data.data)) {
          const trashList = trashRes.data.data;
          setTrashCount(trashList.length);

          if (trashList.length === 0) {
            setHasNewTrash(false);
          } else {
            const lastSeenTrashTime = localStorage.getItem('asms_last_seen_trash');
            if (!lastSeenTrashTime) {
              setHasNewTrash(true);
            } else {
              const lastSeenDate = new Date(lastSeenTrashTime);
              const newItems = trashList.filter((item) => new Date(item.deletedAt) > lastSeenDate);
              setHasNewTrash(newItems.length > 0);
            }
          }
        }
      }
    } catch (err) {
      // Silently catch in polling
    }
  }, [isAuthenticated, role]);

  useEffect(() => {
    checkBadges();
    const interval = setInterval(checkBadges, 20000); // Check every 20s
    return () => clearInterval(interval);
  }, [checkBadges]);

  const markNoticesSeen = () => {
    localStorage.setItem('asms_last_seen_notice', new Date().toISOString());
    setHasUnseenNotices(false);
    setUnreadNoticesCount(0);
  };

  const markTrashSeen = () => {
    localStorage.setItem('asms_last_seen_trash', new Date().toISOString());
    setHasNewTrash(false);
  };

  const triggerTrashAdded = () => {
    setHasNewTrash(true);
    setTrashCount((prev) => prev + 1);
    // Refresh to get latest state from backend
    setTimeout(checkBadges, 300);
  };

  const triggerNoticeAdded = () => {
    setHasUnseenNotices(true);
    setUnreadNoticesCount((prev) => prev + 1);
    setTimeout(checkBadges, 300);
  };

  return (
    <BadgeContext.Provider
      value={{
        hasNewTrash,
        trashCount,
        hasUnseenNotices,
        unreadNoticesCount,
        markNoticesSeen,
        markTrashSeen,
        triggerTrashAdded,
        triggerNoticeAdded,
        checkBadges
      }}
    >
      {children}
    </BadgeContext.Provider>
  );
};

export const useBadge = () => useContext(BadgeContext);
