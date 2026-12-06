import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import QRCode from 'qrcode';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Calendar,
  BookOpen,
  Save,
  Download,
  CreditCard,
  GraduationCap,
  RotateCw,
  ShieldCheck,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

const StudentProfilePage = () => {
  const { user, profile, refreshUser } = useAuth();
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Digital ID Card Modal & Animation State
  const [isIdModalOpen, setIsIdModalOpen] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [isDownloadingCard, setIsDownloadingCard] = useState(false);

  // Hidden clean export ref (renders Front + Back side-by-side for crisp PDF download)
  const idCardExportRef = useRef(null);

  useEffect(() => {
    if (profile) {
      setPhone(profile.contact?.phone || user?.phone || '');
      setAddress(profile.contact?.address || '');
      setGuardianName(profile.guardianInfo?.name || '');
      setGuardianPhone(profile.guardianInfo?.phone || '');
    }
  }, [profile, user]);

  // Generate local scannable QR code when profile/user loads
  useEffect(() => {
    if (!profile) return;
    const payload = [
      'ASMS ACADEMY OFFICIAL STUDENT ID',
      `Name: ${user?.name || 'Student'}`,
      `Roll No: ${profile.rollNo || 'N/A'}`,
      `Course: ${profile.classId?.name || 'Class'} (Sec ${profile.section || 'A'})`,
      `Status: ${profile.status || 'Active'}`,
      `Valid Till: 30 Jun 2027`
    ].join('\n');

    QRCode.toDataURL(payload, { width: 240, margin: 1, color: { dark: '#0F172A', light: '#FFFFFF' } })
      .then((url) => setQrCodeUrl(url))
      .catch((err) => console.error('QR generation failed:', err));
  }, [profile, user]);

  const avatarUrl = user?.avatar
    ? user.avatar.startsWith('http')
      ? user.avatar
      : `http://localhost:5000${user.avatar}`
    : 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200';

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!profile) return;
    setIsSaving(true);
    try {
      const res = await api.put(`/students/${profile._id}`, {
        phone,
        address,
        guardianName,
        guardianPhone
      });
      if (res.data.success) {
        toast.success('Contact info updated successfully');
        await refreshUser();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -(y * 10), y: x * 10 });
  };

  const handleCardMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const handleDownloadIdCard = async () => {
    if (!profile?._id) return;
    setIsDownloadingCard(true);
    const safeRoll = (profile?.rollNo || 'Student').replace(/[\/\\]/g, '_');

    try {
      if (idCardExportRef.current) {
        const canvas = await html2canvas(idCardExportRef.current, {
          scale: 3,
          useCORS: true,
          backgroundColor: '#F8FAFC',
          logging: false
        });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'mm',
          format: 'a4'
        });

        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();
        const margin = 16;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;

        let imgW = maxW;
        let imgH = (canvas.height * imgW) / canvas.width;
        if (imgH > maxH) {
          imgH = maxH;
          imgW = (canvas.width * imgH) / canvas.height;
        }
        const x = (pageW - imgW) / 2;
        const y = (pageH - imgH) / 2;

        pdf.addImage(imgData, 'PNG', x, y, imgW, imgH, undefined, 'FAST');
        pdf.save(`ID_Card_${safeRoll}.pdf`);
        toast.success('Digital ID Card downloaded!');
        return;
      }

      // Fallback to server PDF endpoint
      const res = await api.get(`/students/${profile._id}/id-card`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ID_Card_${safeRoll}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      toast.success('Digital ID Card downloaded!');
    } catch (err) {
      // Final fallback to server endpoint if html2canvas encounters a CORS image taint
      try {
        const res = await api.get(`/students/${profile._id}/id-card`, { responseType: 'blob' });
        const blob = new Blob([res.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ID_Card_${safeRoll}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
        toast.success('Digital ID Card downloaded!');
      } catch (fallbackErr) {
        toast.error('Failed to download Digital ID Card');
      }
    } finally {
      setIsDownloadingCard(false);
    }
  };

  // Shared Front & Back Card JSX builders for both Interactive Modal & Crisp PDF Export
  const renderCardFront = () => (
    <div className="w-full h-full rounded-[24px] overflow-hidden bg-white text-slate-900 border border-slate-200/90 shadow-2xl flex flex-col justify-between relative select-none">
      {/* Subtle Decorative Mesh */}
      <div className="absolute -right-14 -bottom-14 w-44 h-44 rounded-full bg-blue-500/5 pointer-events-none" />
      <div className="absolute -left-10 top-24 w-32 h-32 rounded-full bg-indigo-500/5 pointer-events-none" />

      {/* Header Band */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] px-5 py-4 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(59,130,246,0.35),transparent_55%)]" />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <div className="text-xs font-extrabold tracking-wider uppercase">ASMS Academy</div>
              <div className="text-[10px] text-slate-300 tracking-wide">Student Identity Card</div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-[10px] font-bold text-blue-200 tracking-wider">
            2026–27
          </span>
        </div>
      </div>

      {/* Main Body */}
      <div className="px-5 py-4 flex-1 flex flex-col items-center text-center justify-center relative z-10">
        <div className="relative mb-3">
          <img
            src={avatarUrl}
            alt={user?.name}
            crossOrigin="anonymous"
            className="w-20 h-20 rounded-2xl object-cover border-[3px] border-white shadow-lg ring-2 ring-blue-500/30"
          />
          <span
            title="Verified Student"
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-emerald-500 text-white border-2 border-white flex items-center justify-center shadow"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
          </span>
        </div>

        <h3 className="text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
          {user?.name || 'Student Name'}
        </h3>
        <div className="mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 font-mono text-[11px] font-bold">
          <span>ROLL NO: {profile?.rollNo || 'N/A'}</span>
        </div>
        <div className="text-xs font-semibold text-slate-500 mt-1.5">
          {profile?.classId?.name || 'Academic Program'} • Section {profile?.section || 'A'}
        </div>

        {/* Clean Info Grid */}
        <div className="w-full mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-left">
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Contact</div>
            <div className="text-[11px] font-semibold text-slate-800 truncate mt-0.5">
              {profile?.contact?.phone || user?.phone || 'Not provided'}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Valid Thru</div>
            <div className="text-[11px] font-semibold text-slate-800 mt-0.5">30 Jun 2027</div>
          </div>
          <div className="col-span-2 p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Official Email</div>
              <div className="text-[11px] font-semibold text-slate-800 truncate">{user?.email}</div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 text-[9px] font-bold uppercase shrink-0">
              {profile?.status || 'Active'}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Strip */}
      <div className="px-5 py-2.5 bg-slate-900 text-white flex items-center justify-between text-[10px]">
        <span className="text-slate-300 font-medium">Authorized Digital Pass</span>
        <span className="font-mono text-blue-300 font-bold tracking-widest">ASMS-VERIFIED</span>
      </div>
    </div>
  );

  const renderCardBack = () => (
    <div className="w-full h-full rounded-[24px] overflow-hidden bg-white text-slate-900 border border-slate-200/90 shadow-2xl flex flex-col justify-between relative select-none">
      {/* Top Magnetic-Style Strip */}
      <div className="bg-slate-900 h-11 w-full flex items-center justify-between px-5 text-white">
        <span className="text-[10px] font-bold tracking-widest uppercase text-slate-300">
          Verification & Emergency Info
        </span>
        <ShieldCheck className="w-4 h-4 text-emerald-400" />
      </div>

      {/* QR Code & Details */}
      <div className="px-5 py-4 flex-1 flex flex-col items-center justify-between">
        <div className="flex flex-col items-center">
          <div className="p-2.5 rounded-2xl bg-white border-2 border-slate-200 shadow-sm">
            {qrCodeUrl ? (
              <img src={qrCodeUrl} alt="Student Verification QR" className="w-28 h-28 object-contain" />
            ) : (
              <div className="w-28 h-28 bg-slate-100 rounded-xl flex items-center justify-center text-[10px] text-slate-400">
                Generating QR...
              </div>
            )}
          </div>
          <span className="text-[10px] font-semibold text-slate-400 mt-2 uppercase tracking-wider">
            Scan to Verify Identity
          </span>
        </div>

        <div className="w-full space-y-2 text-left mt-2">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Guardian / Emergency</div>
            <div className="text-xs font-bold text-slate-800 mt-0.5">
              {profile?.guardianInfo?.name || 'Parent / Guardian'}
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              {profile?.guardianInfo?.phone || 'Emergency contact not set'}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Residential Address</div>
            <div className="text-[11px] text-slate-700 line-clamp-2 mt-0.5">
              {profile?.contact?.address || address || 'Registered Campus / Local Address'}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Note */}
      <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 text-center text-[9.5px] text-slate-500 leading-snug">
        This card is the property of ASMS Academy. If found, please return to the Student Affairs Office.
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            My Academic Profile
          </h1>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Manage your personal contact info, guardian records, and official digital ID card
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setIsFlipped(false);
            setIsIdModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-bold transition-all shadow-md shadow-blue-500/20 flex items-center space-x-2 w-fit"
        >
          <CreditCard className="w-4 h-4" />
          <span>Open 3D Digital ID Card</span>
        </button>
      </div>

      {/* Main 2-Column Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Hero + Form */}
        <div className="lg:col-span-8 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl overflow-hidden shadow-sm">
          {/* Top Gradient Banner */}
          <div className="h-32 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#090D16] relative z-0 overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(59,130,246,0.28),transparent_55%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(99,102,241,0.22),transparent_50%)]" />
            <div className="absolute top-4 right-5 hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white/90">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>ASMS Student Portal</span>
            </div>
          </div>

          <div className="px-6 md:px-8 pb-8 relative z-10">
            {/* Avatar & Identity Header (No Banner Overlap!) */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-gray-100 dark:border-[#1F2433]">
              <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                <div className="-mt-14 relative z-20 w-fit">
                  <img
                    src={avatarUrl}
                    alt={user?.name}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white dark:border-[#161A26] shadow-xl bg-gray-100 dark:bg-gray-800"
                  />
                </div>

                <div className="pt-2 sm:pt-3 sm:pb-1">
                  <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                    {user?.name || 'Student'}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2.5 mt-1.5">
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 font-mono text-xs font-bold">
                      Roll No: {profile?.rollNo || 'N/A'}
                    </span>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium">
                      {profile?.classId?.name || 'Academic Class'} • Section {profile?.section || 'A'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold w-fit shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{profile?.status || 'Active'} Student</span>
              </div>
            </div>

            {/* Editable Profile Form */}
            <form onSubmit={handleUpdate} className="mt-6 space-y-5 text-xs sm:text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="flex items-center gap-1.5 font-semibold text-gray-500 dark:text-gray-400 mb-2">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user?.email || ''}
                    className="w-full px-4 py-2.5 bg-gray-100 dark:bg-[#11141D] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-500 dark:text-gray-400 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    <Phone className="w-3.5 h-3.5 text-blue-500" />
                    <span>Contact Phone</span>
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>Residential Address</span>
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter your residential address"
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div className="pt-5 border-t border-gray-100 dark:border-[#1F2433]">
                <h3 className="font-bold text-sm sm:text-base text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-500" />
                  <span>Guardian & Emergency Contact</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-2">Guardian Name</label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      placeholder="Parent / Guardian full name"
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-2">Guardian Contact</label>
                    <input
                      type="text"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-[#1F2433] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-gray-400">
                  Updated contact & guardian info syncs with your Digital ID Card.
                </span>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black font-bold hover:opacity-90 transition-opacity flex items-center justify-center space-x-2 shadow-sm disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Updating...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Digital ID Card Quick Showcase + Academic Details */}
        <div className="lg:col-span-4 space-y-6">
          {/* Interactive Digital ID Card Preview Widget */}
          <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white">Digital Student ID</h3>
                  <p className="text-[11px] text-gray-400">Official QR-Verified Pass</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold">
                VERIFIED
              </span>
            </div>

            {/* Compact Smart Card Preview */}
            <div
              onClick={() => {
                setIsFlipped(false);
                setIsIdModalOpen(true);
              }}
              className="group relative rounded-2xl overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1120] p-5 text-white cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 border border-slate-700/60"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(59,130,246,0.35),transparent_55%)] pointer-events-none" />
              <div className="relative flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-400" />
                  <span className="text-[10px] font-extrabold tracking-widest uppercase text-slate-200">
                    ASMS Academy
                  </span>
                </div>
                <span className="text-[10px] font-mono text-blue-300 font-bold">2026–27</span>
              </div>

              <div className="relative flex items-center gap-3.5">
                <img
                  src={avatarUrl}
                  alt={user?.name}
                  className="w-14 h-14 rounded-xl object-cover border-2 border-white/20 shadow"
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-white truncate">{user?.name}</div>
                  <div className="text-[11px] font-mono text-blue-300 font-semibold mt-0.5">
                    {profile?.rollNo || 'N/A'}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {profile?.classId?.name || 'Class'} • Sec {profile?.section || 'A'}
                  </div>
                </div>
              </div>

              <div className="relative mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-300">
                <span>Click to flip & view QR</span>
                <span className="font-semibold text-blue-300 group-hover:translate-x-0.5 transition-transform">
                  Open 3D →
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setIsIdModalOpen(true);
                }}
                className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>3D Preview</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadIdCard}
                disabled={isDownloadingCard}
                className="px-3 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold flex items-center justify-center gap-1.5 transition-opacity disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloadingCard ? 'Saving...' : 'Download PDF'}</span>
              </button>
            </div>
          </div>

          {/* Academic Details Summary */}
          <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-5 shadow-sm space-y-3.5">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-purple-500" />
              <span>Enrollment Summary</span>
            </h3>
            <div className="space-y-2.5 text-xs">
              {[
                { label: 'Program / Class', value: profile?.classId?.name || 'N/A' },
                { label: 'Section', value: `Section ${profile?.section || 'A'}` },
                { label: 'Gender', value: profile?.gender || 'N/A' },
                {
                  label: 'Admission Date',
                  value: profile?.admissionDate
                    ? new Date(profile.admissionDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })
                    : 'N/A'
                }
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-2 px-3 rounded-xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433]"
                >
                  <span className="text-gray-500 dark:text-gray-400">{row.label}</span>
                  <span className="font-bold text-gray-900 dark:text-white">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 3D Animated Digital ID Card Modal */}
      <Modal
        isOpen={isIdModalOpen}
        onClose={() => setIsIdModalOpen(false)}
        title="Digital Student Identity Card"
        maxWidth="max-w-lg"
      >
        <div className="flex flex-col items-center space-y-5 py-2">
          {/* 3D Flip + Mouse Tilt Card Container */}
          <div
            className="w-[315px] h-[470px] cursor-pointer"
            style={{ perspective: '1200px' }}
            onMouseMove={handleCardMouseMove}
            onMouseLeave={handleCardMouseLeave}
            onClick={() => setIsFlipped((f) => !f)}
          >
            <div
              className="relative w-full h-full transition-transform duration-700"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${tilt.x}deg) rotateY(${(isFlipped ? 180 : 0) + tilt.y}deg)`,
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            >
              {/* Front Face */}
              <div
                className="absolute inset-0 w-full h-full"
                style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
              >
                {renderCardFront()}
              </div>

              {/* Back Face */}
              <div
                className="absolute inset-0 w-full h-full"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)'
                }}
              >
                {renderCardBack()}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-gray-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            <span>Hover to tilt • Click card or Flip button to view QR verification side</span>
          </p>

          {/* Modal Action Buttons */}
          <div className="w-full flex items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-[#1F2433]">
            <button
              type="button"
              onClick={() => setIsFlipped((f) => !f)}
              className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center space-x-2 transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{isFlipped ? 'Show Front Side' : 'Flip to Back (QR)'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadIdCard}
              disabled={isDownloadingCard}
              className="px-5 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold flex items-center space-x-2 transition-opacity shadow-sm disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloadingCard ? 'Generating PDF...' : 'Download ID Card PDF'}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Offscreen Side-by-Side Front + Back Container for High-Res PDF Export */}
      <div className="fixed left-[-9999px] top-0 pointer-events-none" aria-hidden="true">
        <div
          ref={idCardExportRef}
          className="p-10 bg-[#F8FAFC] flex items-center justify-center gap-10"
          style={{ width: '760px' }}
        >
          <div className="w-[315px] h-[470px]">{renderCardFront()}</div>
          <div className="w-[315px] h-[470px]">{renderCardBack()}</div>
        </div>
      </div>
    </div>
  );
};

export default StudentProfilePage;
