import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useBadge } from '../../context/BadgeContext';
import api from '../../api/axiosClient';
import { Search, Bell, Sun, Moon, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Topbar = ({ isCollapsed, onSearch }) => {
  const { user, role } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadNoticesCount, markNoticesSeen } = useBadge();
  const navigate = useNavigate();

  const [searchValue, setSearchValue] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [recentNotices, setRecentNotices] = useState([]);
  const [isLoadingNotices, setIsLoadingNotices] = useState(false);
  const notifRef = useRef(null);

  const placeholderText =
    role === 'admin' || role === 'teacher'
      ? 'Search students by name, roll no, or phone...'
      : 'Search notices, circulars...';

  // Close notifications dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleNotifications = async () => {
    const nextState = !showNotifications;
    setShowNotifications(nextState);
    if (nextState) {
      setIsLoadingNotices(true);
      try {
        const res = await api.get('/notices');
        if (res.data.success && Array.isArray(res.data.data)) {
          setRecentNotices(res.data.data.slice(0, 5));
        }
      } catch (err) {
        console.error('Failed to load notifications:', err);
      } finally {
        setIsLoadingNotices(false);
      }
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (onSearch) onSearch(trimmed);

    if (role === 'admin' || role === 'teacher') {
      navigate(trimmed ? `/admin/students?search=${encodeURIComponent(trimmed)}` : '/admin/students');
    } else if (role === 'student') {
      navigate('/student/notices');
    }
  };

  const avatarUrl = user?.avatar
    ? (user.avatar.startsWith('http') ? user.avatar : `http://localhost:5000${user.avatar}`)
    : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

  const roleLabel = role === 'admin' ? 'Admin' : role === 'teacher' ? 'Faculty' : 'Student';

  return (
    <header
      className={`h-16 fixed top-0 right-0 z-30 bg-white/90 dark:bg-[#11141D]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#1F2433] flex items-center justify-between px-6 lg:px-8 topbar-gpu-transition ${
        isCollapsed ? 'left-[80px]' : 'left-[280px]'
      }`}
    >
      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="relative w-full max-w-lg">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          placeholder={placeholderText}
          className="w-full pl-10 pr-4 py-2.5 text-xs md:text-sm bg-gray-50/80 dark:bg-[#161A26]/80 border border-gray-200 dark:border-[#202637] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white transition-all"
        />
      </form>

      {/* Right Controls */}
      <div className="flex items-center space-x-3 ml-4">
        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={handleToggleNotifications}
            title="Notifications"
            className="p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-colors relative"
          >
            <Bell className="w-5 h-5" />
            {unreadNoticesCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadNoticesCount > 9 ? '9+' : unreadNoticesCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#22283A] rounded-2xl shadow-xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-gray-100 dark:border-gray-800">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  Notifications {unreadNoticesCount > 0 ? `(${unreadNoticesCount} new)` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    markNoticesSeen();
                  }}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              </div>

              <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
                {isLoadingNotices ? (
                  <div className="py-6 text-center text-gray-400">Loading notices...</div>
                ) : recentNotices.length === 0 ? (
                  <div className="py-6 text-center text-gray-400">No recent notices found.</div>
                ) : (
                  recentNotices.map((n) => (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        markNoticesSeen();
                        navigate(role === 'student' ? '/student/notices' : '/admin/notices');
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800/70 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-900 dark:text-white truncate">{n.title}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            n.priority === 'Urgent'
                              ? 'bg-rose-500/10 text-rose-500'
                              : n.priority === 'Important'
                              ? 'bg-amber-500/10 text-amber-500'
                              : 'bg-blue-500/10 text-blue-500'
                          }`}
                        >
                          {n.priority}
                        </span>
                      </div>
                      <div className="text-gray-500 dark:text-gray-400 text-[11px] line-clamp-1 mt-0.5">
                        {n.description}
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="pt-2.5 mt-2.5 border-t border-gray-100 dark:border-gray-800 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    markNoticesSeen();
                    navigate(role === 'student' ? '/student/notices' : '/admin/notices');
                  }}
                  className="text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white"
                >
                  View all notices →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle Icon */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-2 rounded-xl text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* User Pill */}
        <button
          type="button"
          onClick={() => navigate(role === 'student' ? '/student/profile' : '/admin/profile')}
          className="flex items-center pl-2 space-x-2 border-l border-gray-200 dark:border-gray-800 cursor-pointer hover:opacity-80 transition-opacity"
        >
          <img
            src={avatarUrl}
            alt={user?.name}
            className="w-8 h-8 rounded-full object-cover border border-gray-200 dark:border-gray-700"
          />
          <div className="hidden md:block text-left">
            <div className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">
              {user?.name || 'User'}
            </div>
            <div className="text-[10px] text-gray-400 dark:text-gray-500 capitalize">
              {roleLabel}
            </div>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden md:block" />
        </button>
      </div>
    </header>
  );
};

export default Topbar;
