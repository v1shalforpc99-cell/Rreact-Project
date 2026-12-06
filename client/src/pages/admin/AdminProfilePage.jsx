import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../api/axiosClient';
import {
  User,
  Mail,
  Phone,
  Shield,
  Save,
  Camera,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
  Sun,
  Moon,
  Monitor,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Calendar,
  ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();

  // Profile form
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [isChangingPw, setIsChangingPw] = useState(false);

  // Active section tab
  const [activeTab, setActiveTab] = useState('profile');

  // Resolve avatar URL
  const avatarUrl = avatarPreview
    ? avatarPreview
    : user?.avatar
      ? (user.avatar.startsWith('http') ? user.avatar : `http://localhost:5000${user.avatar}`)
      : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('phone', phone);
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }
      const result = await updateProfile(formData);
      if (result?.success) {
        setAvatarFile(null);
        setAvatarPreview(null);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setIsChangingPw(true);
    try {
      const res = await api.put('/auth/change-password', { currentPassword, newPassword });
      if (res.data.success) {
        toast.success(res.data.message || 'Password changed successfully');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setIsChangingPw(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'preferences', label: 'Preferences', icon: Monitor }
  ];

  const roleLabel = user?.role === 'admin' ? 'Super Administrator' : user?.role === 'teacher' ? 'Faculty / Teacher' : 'Student';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Account Settings
          </h1>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Manage your personal information, security credentials, and workspace preferences
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] text-xs font-semibold text-gray-700 dark:text-gray-300 shadow-sm w-fit">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Active Session</span>
        </div>
      </div>

      {/* Profile Hero Card */}
      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl overflow-hidden shadow-sm">
        {/* Top Banner */}
        <div className="h-32 sm:h-36 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#090D16] relative z-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_40%,rgba(59,130,246,0.22),transparent_55%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_25%,rgba(99,102,241,0.18),transparent_50%)]" />
          <div className="absolute top-4 right-5 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white/90">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>ASMS Verified Console</span>
          </div>
        </div>

        {/* Avatar + Info Row */}
        <div className="px-6 md:px-8 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-5 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end gap-5">
            {/* Avatar with Upload Button */}
            <div className="relative z-20 group -mt-14 sm:-mt-16 w-fit">
              <img
                src={avatarUrl}
                alt={user?.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white dark:border-[#161A26] shadow-xl bg-gray-100 dark:bg-gray-800"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Change profile photo"
                className="absolute inset-0 rounded-2xl bg-black/0 group-hover:bg-black/50 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer"
              >
                <Camera className="w-6 h-6 text-white" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload new photo"
                className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-black dark:bg-white text-white dark:text-black border-2 border-white dark:border-[#161A26] flex items-center justify-center shadow-md hover:scale-105 transition-transform cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            {/* Name & Badges cleanly inside card body */}
            <div className="min-w-0 pt-1 sm:pb-1">
              <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight truncate">
                {user?.name || 'Administrator'}
              </h2>
              <div className="flex flex-wrap items-center gap-2.5 mt-1.5">
                <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 uppercase tracking-wider">
                  {roleLabel}
                </span>
                <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  {user?.email}
                </span>
              </div>
            </div>
          </div>

          {/* Member Since Pill */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-200 dark:border-[#1F2433] text-xs text-gray-500 dark:text-gray-400 w-fit">
            <Calendar className="w-3.5 h-3.5 text-blue-500" />
            <span>
              Joined{' '}
              <strong className="text-gray-800 dark:text-gray-200">
                {user?.createdAt
                  ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
                  : '2026'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 p-1.5 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl w-fit shadow-sm">
        {tabs.map((tab) => {
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-black dark:bg-white text-white dark:text-black shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800/50'
              }`}
            >
              <TabIcon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="transition-all duration-300">
        {/* ───── PROFILE TAB ───── */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-6 md:p-8 shadow-sm">
              <div className="flex items-center justify-between pb-5 mb-6 border-b border-gray-100 dark:border-[#1F2433]">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">Personal Information</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Update your display name, email address, and contact details
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleProfileSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Display Name */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <User className="w-3.5 h-3.5 text-gray-400" />
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-shadow"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <Mail className="w-3.5 h-3.5 text-gray-400" />
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-shadow"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <Phone className="w-3.5 h-3.5 text-gray-400" />
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-shadow"
                  />
                </div>

                {/* Role (Read-only) */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <Shield className="w-3.5 h-3.5 text-gray-400" />
                    Account Role
                  </label>
                  <input
                    type="text"
                    value={roleLabel}
                    readOnly
                    className="w-full px-4 py-2.5 text-sm bg-gray-100 dark:bg-[#11141D] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-500 dark:text-gray-400 cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Avatar Upload Info */}
              {avatarFile && (
                <div className="flex items-center justify-between gap-2 px-4 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs font-medium">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4" />
                    <span>
                      New profile picture ready to upload: <strong>{avatarFile.name}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarFile(null);
                      setAvatarPreview(null);
                    }}
                    className="text-xs underline hover:opacity-80"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="pt-5 border-t border-gray-100 dark:border-[#1F2433] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-gray-400">
                  Changes will update across your sidebar, topbar, and audit logs.
                </p>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black text-sm font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
            </div>

            {/* Right Bento Sidebar: Console Summary & Quick Controls */}
            <div className="lg:col-span-4 space-y-5">
              <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white">Console Summary</h4>
                    <p className="text-xs text-gray-400">Access & workspace status</p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  {[
                    { label: 'Access Level', value: roleLabel },
                    { label: 'Platform', value: 'ASMS v2.1' },
                    { label: 'Theme', value: theme === 'dark' ? 'Dark Mode' : 'Light Mode' },
                    { label: 'Session', value: 'Verified Active' }
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between py-2 px-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]"
                    >
                      <span className="text-gray-500 dark:text-gray-400">{item.label}</span>
                      <span className="font-bold text-gray-900 dark:text-white">{item.value}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('security')}
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('preferences')}
                    className="px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Monitor className="w-3.5 h-3.5 text-violet-500" />
                    <span>Theme</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ───── SECURITY TAB ───── */}
        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-6 md:p-8 shadow-sm">
              <div className="flex items-center gap-3.5 pb-5 mb-6 border-b border-gray-100 dark:border-[#1F2433]">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">Change Password</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Enter your current password and choose a strong new password
                  </p>
                </div>
              </div>

              <form onSubmit={handlePasswordChange} className="space-y-5">
                {/* Current Password */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <Lock className="w-3.5 h-3.5 text-gray-400" />
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      placeholder="Enter current password"
                      className="w-full px-4 py-2.5 pr-10 text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-shadow"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                    >
                      {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <KeyRound className="w-3.5 h-3.5 text-gray-400" />
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      className="w-full px-4 py-2.5 pr-10 text-sm bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white transition-shadow"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                    >
                      {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {/* Strength indicator */}
                  {newPassword.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            newPassword.length < 6
                              ? 'w-1/4 bg-rose-500'
                              : newPassword.length < 10
                              ? 'w-2/4 bg-amber-500'
                              : newPassword.length < 14
                              ? 'w-3/4 bg-blue-500'
                              : 'w-full bg-emerald-500'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          newPassword.length < 6
                            ? 'text-rose-500'
                            : newPassword.length < 10
                            ? 'text-amber-500'
                            : newPassword.length < 14
                            ? 'text-blue-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {newPassword.length < 6 ? 'Weak' : newPassword.length < 10 ? 'Fair' : newPassword.length < 14 ? 'Good' : 'Strong'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <Lock className="w-3.5 h-3.5 text-gray-400" />
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="Re-enter new password"
                    className={`w-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-[#0C0E14] border rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 transition-shadow ${
                      confirmPassword && confirmPassword !== newPassword
                        ? 'border-rose-400 focus:ring-rose-500'
                        : confirmPassword && confirmPassword === newPassword
                        ? 'border-emerald-400 focus:ring-emerald-500'
                        : 'border-gray-200 dark:border-[#1F2433] focus:ring-black dark:focus:ring-white'
                    }`}
                  />
                  {confirmPassword && confirmPassword !== newPassword && (
                    <p className="mt-1.5 text-rose-500 flex items-center gap-1 text-xs">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Passwords do not match
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-100 dark:border-[#1F2433] flex justify-end">
                  <button
                    type="submit"
                    disabled={isChangingPw || !currentPassword || !newPassword || newPassword !== confirmPassword}
                    className="px-6 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black text-sm font-bold hover:opacity-90 transition-opacity flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    <Shield className="w-4 h-4" />
                    <span>{isChangingPw ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Security Tips Side Card */}
            <div className="lg:col-span-5 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-6 md:p-8 shadow-sm flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-gray-900 dark:text-white">Security Guidelines</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Keep your admin console protected</p>
                  </div>
                </div>

                <ul className="space-y-3 pt-2 text-xs text-gray-600 dark:text-gray-300">
                  <li className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Use at least 8–12 characters mixing letters, numbers, and symbols.</span>
                  </li>
                  <li className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Avoid reusing passwords used on other college portals or accounts.</span>
                  </li>
                  <li className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Lock your session from the profile menu when stepping away.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* ───── PREFERENCES TAB ───── */}
        {activeTab === 'preferences' && (
          <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex items-center gap-3.5 pb-5 mb-6 border-b border-gray-100 dark:border-[#1F2433]">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                <Monitor className="w-5 h-5 text-violet-500" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Appearance & Preferences</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Customize the look and behavior of your admin dashboard
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Theme Selection */}
              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider block mb-3">
                  Interface Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    {
                      id: 'light',
                      label: 'Light Mode',
                      icon: Sun,
                      desc: 'Clean, bright daytime interface',
                      previewBg: 'bg-[#F8FAFC] border-gray-200',
                      barBg: 'bg-gray-200'
                    },
                    {
                      id: 'dark',
                      label: 'Dark Mode',
                      icon: Moon,
                      desc: 'Low-glare dark interface',
                      previewBg: 'bg-[#0C0E14] border-gray-700',
                      barBg: 'bg-gray-700'
                    }
                  ].map((t) => {
                    const ThemeIcon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTheme(t.id)}
                        className={`relative p-4 rounded-2xl border-2 transition-all duration-200 text-left ${
                          theme === t.id
                            ? 'border-black dark:border-white shadow-md bg-gray-50/50 dark:bg-[#11141D]'
                            : 'border-gray-200 dark:border-[#1F2433] hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                        {theme === t.id && (
                          <div className="absolute top-3 right-3">
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                          </div>
                        )}
                        <div className={`w-full h-14 rounded-xl mb-3 border p-2.5 flex flex-col justify-between ${t.previewBg}`}>
                          <div className={`w-1/3 h-2 rounded-full ${t.barBg}`} />
                          <div className="flex gap-2">
                            <div className={`w-1/2 h-2 rounded-full ${t.barBg}`} />
                            <div className={`w-1/4 h-2 rounded-full ${t.barBg}`} />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <ThemeIcon className="w-4 h-4 text-gray-500" />
                          <span className="text-sm font-bold text-gray-900 dark:text-white">{t.label}</span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">{t.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* System Info */}
              <div className="pt-5 border-t border-gray-100 dark:border-[#1F2433]">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider block mb-3">
                  System Information
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Platform', value: 'ASMS v2.1', icon: Sparkles },
                    { label: 'Account Type', value: roleLabel, icon: Shield },
                    {
                      label: 'Member Since',
                      value: user?.createdAt
                        ? new Date(user.createdAt).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })
                        : 'N/A',
                      icon: Calendar
                    }
                  ].map((info) => {
                    const InfoIcon = info.icon;
                    return (
                      <div
                        key={info.label}
                        className="px-4 py-3.5 rounded-2xl bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] flex items-center justify-center text-gray-500">
                          <InfoIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                            {info.label}
                          </div>
                          <div className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">
                            {info.value}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProfilePage;
