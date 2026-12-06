import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Layers,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileText,
  Award,
  Calendar,
  Bell,
  BarChart2,
  Trash2,
  Settings,
  HelpCircle,
  LogOut,
  ChevronUp,
  Sun,
  Moon,
  User,
  PanelLeftClose,
  PanelLeft
} from 'lucide-react';
import { useBadge } from '../../context/BadgeContext';

const Sidebar = ({ isCollapsed, setIsCollapsed }) => {
  const { user, role, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { hasNewTrash, hasUnseenNotices } = useBadge();
  const location = useLocation();
  const navigate = useNavigate();
  const sidebarRef = useRef(null);
  const profileMenuRef = useRef(null);

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });

  // Close popup menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showProfileMenu && !e.target.closest('#profile-dropdown-container')) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showProfileMenu]);

  const adminNavGroups = [
    {
      title: 'Management',
      items: [
        { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/admin/students', label: 'Students', icon: Users },
        { path: '/admin/teachers', label: 'Teachers', icon: GraduationCap },
        { path: '/admin/classes', label: 'Classes & Sections', icon: Layers },
        { path: '/admin/subjects', label: 'Subjects', icon: BookOpen },
        { path: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
        { path: '/admin/fees', label: 'Fees', icon: CreditCard },
        { path: '/admin/exams', label: 'Exams', icon: FileText },
        { path: '/admin/results', label: 'Results', icon: Award },
        { path: '/admin/timetable', label: 'Timetable', icon: Calendar },
        { path: '/admin/notices', label: 'Notices', icon: Bell },
        { path: '/admin/reports', label: 'Reports', icon: BarChart2 }
      ]
    },
    {
      title: 'System',
      items: [
        { path: '/admin/trash', label: 'Trash', icon: Trash2 }
      ]
    }
  ];

  const studentNavGroups = [
    {
      title: 'Academic',
      items: [
        { path: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/student/profile', label: 'Profile', icon: User },
        { path: '/student/attendance', label: 'Attendance', icon: CalendarCheck },
        { path: '/student/fees', label: 'Fees', icon: CreditCard },
        { path: '/student/results', label: 'Results', icon: Award },
        { path: '/student/timetable', label: 'Timetable', icon: Calendar },
        { path: '/student/notices', label: 'Notices', icon: Bell }
      ]
    },
    {
      title: 'Support',
      items: [
        { path: '/student/help', label: 'Help', icon: HelpCircle }
      ]
    }
  ];

  const teacherNavGroups = [
    {
      title: 'Academic',
      items: [
        { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/admin/students', label: 'Students', icon: Users },
        { path: '/admin/classes', label: 'Classes & Sections', icon: Layers },
        { path: '/admin/subjects', label: 'Subjects', icon: BookOpen },
        { path: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
        { path: '/admin/exams', label: 'Exams', icon: FileText },
        { path: '/admin/results', label: 'Results', icon: Award },
        { path: '/admin/timetable', label: 'Timetable', icon: Calendar },
        { path: '/admin/notices', label: 'Notices', icon: Bell }
      ]
    },
    {
      title: 'Support',
      items: [
        { path: '/admin/help', label: 'Help', icon: HelpCircle }
      ]
    }
  ];

  const navGroups =
    role === 'admin'
      ? adminNavGroups
      : role === 'teacher'
      ? teacherNavGroups
      : studentNavGroups;

  const handleMouseEnter = (e, label) => {
    if (!isCollapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({
      top: rect.top + rect.height / 2 - 14,
      left: rect.right + 12
    });
    setHoveredItem(label);
  };

  const handleMouseLeave = () => {
    setHoveredItem(null);
  };

  // Resolve avatar URL (handle relative paths from server)
  const avatarUrl = user?.avatar
    ? (user.avatar.startsWith('http') ? user.avatar : `http://localhost:5000${user.avatar}`)
    : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

  return (
    <>
      <aside
        ref={sidebarRef}
        className={`fixed top-0 left-0 bottom-0 z-40 bg-white dark:bg-[#11141D] border-r border-[#E2E8F0] dark:border-[#1F2433] flex flex-col justify-between select-none overflow-x-hidden sidebar-gpu-transition ${
          isCollapsed ? 'w-[80px]' : 'w-[280px]'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100 dark:border-[#1F2433] overflow-hidden flex-shrink-0">
          <div className={`flex items-center ${isCollapsed ? 'justify-center w-full' : 'space-x-3 overflow-hidden'}`}>
            {isCollapsed ? (
              <button
                type="button"
                onClick={() => setIsCollapsed(false)}
                title="Expand sidebar"
                className="group relative w-11 h-11 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center flex-shrink-0 shadow-sm hover:scale-105 transition-transform cursor-pointer"
              >
                <GraduationCap className="w-5.5 h-5.5 group-hover:opacity-0 transition-opacity" />
                <PanelLeft className="w-5.5 h-5.5 absolute inset-0 m-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ) : (
              <>
                <div className="w-10 h-10 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center flex-shrink-0 shadow-sm">
                  <GraduationCap className="w-5.5 h-5.5" />
                </div>
                <div className="leading-tight overflow-hidden whitespace-nowrap transition-opacity duration-200">
                  <div className="font-extrabold text-[15px] text-gray-900 dark:text-white tracking-tight">ASMS</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 capitalize font-medium">
                    {role === 'admin' ? 'Admin Panel' : role === 'teacher' ? 'Faculty Panel' : 'Student Panel'}
                  </div>
                </div>
              </>
            )}
          </div>

          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              title="Collapse sidebar"
              className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-4">
          {navGroups.map((group, idx) => (
            <div key={idx} className="space-y-1">
              <div
                className={`px-3 text-xs font-bold tracking-wider text-gray-400 dark:text-gray-500 uppercase overflow-hidden whitespace-nowrap transition-all duration-200 ${
                  isCollapsed ? 'opacity-0 max-h-0 py-0' : 'opacity-100 max-h-6 py-1'
                }`}
              >
                {group.title}
              </div>

              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                const isTrashItem = item.path.includes('/trash');
                const isNoticeItem = item.path.includes('/notices');
                const hasRedDot = (isTrashItem && hasNewTrash) || (isNoticeItem && hasUnseenNotices);

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onMouseEnter={(e) => handleMouseEnter(e, hasRedDot ? `${item.label} (New)` : item.label)}
                    onMouseLeave={handleMouseLeave}
                    className={`group relative flex items-center ${
                      isCollapsed ? 'w-11 h-11 mx-auto justify-center px-0 hover:scale-105' : 'w-full px-3.5 py-2.5'
                    } rounded-xl text-[14.5px] font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm font-bold'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-gray-800/60'
                    }`}
                  >
                    <div className={`relative flex items-center justify-center ${isCollapsed ? '' : 'mr-3.5'} flex-shrink-0`}>
                      <Icon className="w-[18px] h-[18px]" />
                      {hasRedDot && isCollapsed && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#11141D] animate-pulse shadow-sm shadow-rose-500/50" />
                      )}
                    </div>

                    {!isCollapsed && (
                      <>
                        <span className="truncate flex-1 overflow-hidden whitespace-nowrap transition-opacity duration-200">
                          {item.label}
                        </span>
                        {hasRedDot && (
                          <span className="ml-2 flex items-center flex-shrink-0">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-rose-500/30 animate-pulse shadow-sm shadow-rose-500/50" />
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom User Card & Upward Popover */}
        <div id="profile-dropdown-container" className="p-3.5 border-t border-gray-100 dark:border-[#1F2433] relative flex-shrink-0">
          {/* Upward Sliding Profile Menu — Settings & Logout only */}
          <div
            ref={profileMenuRef}
            className={`absolute bottom-full left-3 mb-2 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#22283A] rounded-2xl shadow-xl z-50 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              showProfileMenu
                ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
            }`}
            style={{ width: isCollapsed ? '210px' : 'calc(100% - 24px)' }}
          >
            {/* Header */}
            <div className="flex items-center space-x-3 p-3 pb-2.5 border-b border-dashed border-gray-200 dark:border-gray-800">
              <img
                src={avatarUrl}
                alt={user?.name}
                className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-gray-700 flex-shrink-0"
              />
              <div className="min-w-0 flex-1 overflow-hidden">
                <div className="text-xs font-bold text-gray-900 dark:text-white truncate">
                  {user?.name}
                </div>
                <div className="text-[10px] text-gray-400 dark:text-gray-500 truncate">
                  {user?.email}
                </div>
              </div>
            </div>

            {/* Action Links */}
            <div className="p-2 space-y-0.5 text-xs text-gray-600 dark:text-gray-300">
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu(false);
                  navigate(role === 'admin' || role === 'teacher' ? '/admin/profile' : '/student/profile');
                }}
                className="w-full flex items-center px-2.5 py-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 mr-2.5 text-gray-400 flex-shrink-0" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu(false);
                  logout();
                }}
                className="w-full flex items-center px-2.5 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 mr-2.5 flex-shrink-0" />
                <span>Log out</span>
              </button>
            </div>

            {/* Segmented Light / Dark Toggle */}
            <div className="px-3 pb-3 pt-1 border-t border-gray-100 dark:border-gray-800 mt-0.5">
              <div className="grid grid-cols-2 p-1 bg-gray-100 dark:bg-[#0C0E14] rounded-xl text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center justify-center space-x-1.5 py-1.5 rounded-lg transition-all ${
                    theme === 'light'
                      ? 'bg-white text-gray-900 shadow-sm font-semibold'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center space-x-1.5 py-1.5 rounded-lg transition-all ${
                    theme === 'dark'
                      ? 'bg-[#1E2333] text-white shadow-sm font-semibold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </button>
              </div>
            </div>
          </div>

          {/* Profile Button */}
          <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className={`flex items-center ${
              isCollapsed ? 'w-11 h-11 mx-auto justify-center p-0 hover:scale-105' : 'w-full p-2.5'
            } rounded-2xl bg-gray-50 dark:bg-[#161A26] hover:bg-gray-100 dark:hover:bg-[#1C2130] transition-all border border-gray-200/60 dark:border-[#22283A] text-left cursor-pointer`}
          >
            <img
              src={avatarUrl}
              alt={user?.name}
              className="w-9 h-9 rounded-full object-cover border border-gray-200 dark:border-gray-700 flex-shrink-0"
            />
            {!isCollapsed && (
              <>
                <div className="ml-3 flex-1 min-w-0 overflow-hidden">
                  <div className="text-[13.5px] font-bold text-gray-900 dark:text-white truncate">
                    {user?.name || 'Administrator'}
                  </div>
                  <div className="text-xs text-gray-400 dark:text-gray-500 truncate font-medium">
                    {user?.email || 'admin@asms.com'}
                  </div>
                </div>
                <ChevronUp className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-300 ${showProfileMenu ? 'rotate-180' : ''}`} />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Hover Floating Tooltip for Collapsed Sidebar */}
      {isCollapsed && hoveredItem && (
        <div
          style={{ top: tooltipPos.top, left: tooltipPos.left }}
          className="fixed z-50 px-3 py-1.5 rounded-xl bg-gray-900/95 dark:bg-[#1E2333]/95 backdrop-blur-md text-white text-xs font-semibold shadow-2xl border border-gray-700/40 pointer-events-none transition-all duration-150 animate-in fade-in zoom-in-95"
        >
          {hoveredItem}
        </div>
      )}
    </>
  );
};

export default Sidebar;
