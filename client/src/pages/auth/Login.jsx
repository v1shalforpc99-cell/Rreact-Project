import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axiosClient';
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  RotateCw,
  ArrowRight,
  Shield,
  User,
  Users,
  CalendarCheck,
  FileSpreadsheet,
  BarChart3,
  CheckCircle2
} from 'lucide-react';
import { shakeElement } from '../../animations/gsapUtils';
import toast from 'react-hot-toast';

const Login = () => {
  const { login, isAuthenticated, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedRole, setSelectedRole] = useState('admin'); // 'admin' | 'teacher' | 'student'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // CAPTCHA state
  const [captchaId, setCaptchaId] = useState('');
  const [captchaSvg, setCaptchaSvg] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [isLoadingCaptcha, setIsLoadingCaptcha] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cardRef = useRef(null);
  const captchaBoxRef = useRef(null);

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(role === 'admin' || role === 'teacher' ? '/admin/dashboard' : '/student/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, role, navigate, location]);

  // Fetch CAPTCHA on load
  const fetchCaptcha = async () => {
    setIsLoadingCaptcha(true);
    try {
      const res = await api.get('/auth/captcha');
      if (res.data.success) {
        setCaptchaId(res.data.captchaId);
        setCaptchaSvg(res.data.svg);
        setCaptchaInput('');
      }
    } catch (err) {
      console.error('Failed to load CAPTCHA:', err);
    } finally {
      setIsLoadingCaptcha(false);
    }
  };

  useEffect(() => {
    fetchCaptcha();
  }, []);

  // Switch role and clear fields
  const handleRoleChange = (newRole) => {
    setSelectedRole(newRole);
    setEmail('');
    setPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in both email and password');
      return;
    }

    setIsSubmitting(true);
    const result = await login(email, password, captchaId, captchaInput, selectedRole);
    setIsSubmitting(false);

    if (result && result.success) {
      navigate(
        result.user.role === 'admin' || result.user.role === 'teacher'
          ? '/admin/dashboard'
          : '/student/dashboard'
      );
    } else {
      // Wrong credentials or captcha -> refresh captcha and shake form
      fetchCaptcha();
      shakeElement(cardRef.current);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 md:p-8 bg-[#F8FAFC] dark:bg-[#0C0E14] text-gray-900 dark:text-gray-100">
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Left Section: Hero, Branding, Illustrations & Features */}
        <div className="lg:col-span-7 flex flex-col justify-between py-6 lg:pr-8">
          {/* Header */}
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="font-extrabold text-xl tracking-tight text-gray-900 dark:text-white">SMS</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Student Management System</div>
            </div>
          </div>

          {/* Tagline & Headline */}
          <div className="mb-8">
            <div className="inline-block text-[11px] font-bold tracking-widest text-blue-600 dark:text-blue-400 uppercase mb-3 px-3 py-1 rounded-full bg-blue-500/10">
              LEARN • GROW • SUCCEED
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-[1.15] mb-4">
              Student Management <span className="text-blue-600 dark:text-blue-500">System</span>
            </h1>
            <p className="text-base text-gray-600 dark:text-gray-400 max-w-lg leading-relaxed">
              Simplify student records, manage academic activities, and build a better learning experience with end-to-end lifecycle tools.
            </p>
          </div>

          {/* Graphic Illustration Container */}
          <div className="relative mb-10 p-8 rounded-3xl bg-gradient-to-b from-blue-50/70 to-indigo-50/40 dark:from-[#161A26] dark:to-[#11141D] border border-blue-100/60 dark:border-[#1F2433] overflow-hidden">
            {/* Background Decorative Rings */}
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-blue-400/10 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-48 h-48 rounded-full bg-purple-400/10 blur-2xl pointer-events-none" />

            {/* Floating feature pills matching reference */}
            <div className="absolute top-6 left-6 z-10 flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#1C2130] shadow-md border border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-800 dark:text-gray-200">
              <span className="w-6 h-6 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Users className="w-3.5 h-3.5" />
              </span>
              <span>Manage Students</span>
            </div>

            <div className="absolute top-20 left-6 z-10 flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#1C2130] shadow-md border border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-800 dark:text-gray-200">
              <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CalendarCheck className="w-3.5 h-3.5" />
              </span>
              <span>Track Attendance</span>
            </div>

            <div className="absolute top-34 left-6 z-10 flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#1C2130] shadow-md border border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-800 dark:text-gray-200">
              <span className="w-6 h-6 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center">
                <BarChart3 className="w-3.5 h-3.5" />
              </span>
              <span>View Reports</span>
            </div>

            {/* Central Vector / SVG Art */}
            <div className="flex justify-end pr-4 py-4">
              <svg className="w-72 h-52 text-blue-600 dark:text-blue-500" viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Campus Building */}
                <rect x="180" y="70" width="120" height="90" rx="6" fill="currentColor" fillOpacity="0.15" />
                <polygon points="170,70 240,30 310,70" fill="currentColor" fillOpacity="0.25" />
                <rect x="235" y="15" width="4" height="20" fill="currentColor" fillOpacity="0.4" />
                <polygon points="239,15 255,22 239,29" fill="#3B82F6" />
                {/* Building Windows */}
                <rect x="195" y="85" width="20" height="22" rx="3" fill="white" fillOpacity="0.8" />
                <rect x="230" y="85" width="20" height="22" rx="3" fill="white" fillOpacity="0.8" />
                <rect x="265" y="85" width="20" height="22" rx="3" fill="white" fillOpacity="0.8" />
                <rect x="230" y="125" width="20" height="35" rx="3" fill="currentColor" fillOpacity="0.5" />
                {/* Student with laptop */}
                <circle cx="95" cy="90" r="24" fill="#3B82F6" />
                <path d="M60 170 C60 130, 130 130, 130 170" fill="#1D4ED8" />
                <rect x="105" y="135" width="55" height="30" rx="4" fill="#1E293B" transform="rotate(-15 105 135)" />
                <circle cx="120" cy="145" r="3" fill="#60A5FA" />
                {/* Desk */}
                <rect x="40" y="168" width="180" height="12" rx="6" fill="currentColor" fillOpacity="0.2" />
                <rect x="50" y="180" width="8" height="30" fill="currentColor" fillOpacity="0.2" />
                <rect x="200" y="180" width="8" height="30" fill="currentColor" fillOpacity="0.2" />
              </svg>
            </div>
          </div>

          {/* 4 Bottom Feature Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161A26] border border-gray-200/80 dark:border-[#1F2433] text-center">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 mx-auto mb-2 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">Student</div>
              <div className="text-[10px] text-gray-400">Management</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161A26] border border-gray-200/80 dark:border-[#1F2433] text-center">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 mx-auto mb-2 flex items-center justify-center">
                <CalendarCheck className="w-4 h-4" />
              </div>
              <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">Attendance</div>
              <div className="text-[10px] text-gray-400">Tracking</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161A26] border border-gray-200/80 dark:border-[#1F2433] text-center">
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 mx-auto mb-2 flex items-center justify-center">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">Exam & Marks</div>
              <div className="text-[10px] text-gray-400">Management</div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-[#161A26] border border-gray-200/80 dark:border-[#1F2433] text-center">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 mx-auto mb-2 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">Reports &</div>
              <div className="text-[10px] text-gray-400">Analytics</div>
            </div>
          </div>
        </div>

        {/* Right Section: Form Card */}
        <div className="lg:col-span-5">
          <div
            ref={cardRef}
            className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-8 md:p-10 shadow-xl shadow-gray-200/50 dark:shadow-none"
          >
            {/* Top Cap Icon */}
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto mb-5 shadow-md shadow-blue-500/20">
              <GraduationCap className="w-8 h-8" />
            </div>

            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Welcome Back
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Login to access your account
              </p>
            </div>

            {/* Segmented Toggle: [ Admin | Teacher | Student ] */}
            <div className="grid grid-cols-3 p-1 bg-gray-100 dark:bg-[#0C0E14] rounded-2xl mb-6 text-xs font-semibold gap-1">
              <button
                type="button"
                onClick={() => handleRoleChange('admin')}
                className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl transition-all ${
                  selectedRole === 'admin'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('teacher')}
                className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl transition-all ${
                  selectedRole === 'teacher'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Teacher</span>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('student')}
                className={`flex items-center justify-center space-x-1.5 py-2.5 rounded-xl transition-all ${
                  selectedRole === 'student'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Input */}
              <div>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    required
                    className="w-full pl-10 pr-4 py-3 text-sm bg-gray-50/80 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#222838] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    required
                    className="w-full pl-10 pr-10 py-3 text-sm bg-gray-50/80 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#222838] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* SVG CAPTCHA Box */}
              <div ref={captchaBoxRef} className="pt-1">
                <div className="flex items-center space-x-3 mb-2">
                  <div
                    className="h-11 bg-gray-100 dark:bg-gray-800 rounded-xl overflow-hidden flex items-center justify-center border border-gray-200 dark:border-gray-700 px-2 select-none"
                    dangerouslySetInnerHTML={{ __html: captchaSvg }}
                  />
                  <button
                    type="button"
                    onClick={fetchCaptcha}
                    disabled={isLoadingCaptcha}
                    title="Refresh CAPTCHA code"
                    className="p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  >
                    <RotateCw className={`w-4 h-4 ${isLoadingCaptcha ? 'animate-spin' : ''}`} />
                  </button>
                  <input
                    type="text"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    placeholder="Enter code"
                    required
                    className="flex-1 px-3.5 py-2.5 text-sm bg-gray-50/80 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#222838] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all uppercase tracking-widest font-mono font-bold"
                  />
                </div>
              </div>

              {/* Remember Me & Recovery Info */}
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center space-x-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                  />
                  <span className="text-gray-600 dark:text-gray-400">Remember me</span>
                </label>

                {selectedRole === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => toast('Please contact the system administrator to reset your password.')}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    Forgot Password?
                  </button>
                ) : (
                  <span className="text-gray-400 dark:text-gray-500 italic">
                    Contact admin for password
                  </span>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-md shadow-blue-500/25 flex items-center justify-center space-x-2"
              >
                <span>{isSubmitting ? 'Authenticating...' : 'Login'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
