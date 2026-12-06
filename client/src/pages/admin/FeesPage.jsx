import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import {
  CreditCard,
  Download,
  Plus,
  Search,
  FileText,
  CheckCircle,
  Trash2,
  Printer,
  Receipt,
  AlertTriangle,
  X,
  Building2,
  Calendar,
  UserCheck,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';

const FeesPage = () => {
  const [fees, setFees] = useState([]);
  const [feeSummary, setFeeSummary] = useState({
    totalExpected: 0,
    totalCollected: 0,
    totalPendingDue: 0,
    totalOverdue: 0
  });
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedClass, setSelectedClass] = useState('');

  // Modals
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);

  // Digital Receipt Modal
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [receiptFee, setReceiptFee] = useState(null);

  // Delete Confirmation Modal
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [feeToDelete, setFeeToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Payment form
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [refNo, setRefNo] = useState('');

  // Create Fee form
  const [newFee, setNewFee] = useState({
    studentId: '',
    classId: '',
    feeType: 'Semester Fee',
    term: 'Semester 3 (2024-2025)',
    totalAmount: 36000,
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [feeRes, clsRes, stuRes] = await Promise.all([
        api.get('/fees', {
          params: {
            search: searchQuery || undefined,
            status: selectedStatus || undefined,
            classId: selectedClass || undefined,
            limit: 100
          }
        }),
        api.get('/classes'),
        api.get('/students', { params: { limit: 100 } })
      ]);

      if (feeRes.data.success) {
        setFees(feeRes.data.data);
        if (feeRes.data.summary) setFeeSummary(feeRes.data.summary);
      }
      if (clsRes.data.success) setClasses(clsRes.data.data);
      if (stuRes.data.success) setStudents(stuRes.data.data);
    } catch (err) {
      toast.error('Failed to load fees data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedStatus, selectedClass]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedFee) return;

    try {
      const res = await api.post(`/fees/${selectedFee._id}/payment`, {
        amount: Number(paymentAmount),
        mode: paymentMode,
        refNo
      });

      if (res.data.success) {
        toast.success(`Payment recorded! Receipt No: ${res.data.receiptNo}`);
        setIsPaymentOpen(false);
        setPaymentAmount('');
        setRefNo('');
        loadData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    }
  };

  const handleDownloadReceipt = async (feeId, studentName) => {
    try {
      const res = await api.get(`/fees/${feeId}/receipt`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Receipt_${studentName || 'Student'}.pdf`;
      a.click();
      toast.success('Fee receipt PDF downloaded');
    } catch (err) {
      toast.error('Failed to download receipt');
    }
  };

  const handleExportExcel = async () => {
    try {
      const res = await api.get('/fees/export/excel', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Fee_Defaulters_Ledger.xlsx';
      a.click();
      toast.success('Fee report downloaded');
    } catch (err) {
      toast.error('Export failed');
    }
  };

  const handleCreateFee = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/fees', newFee);
      if (res.data.success) {
        toast.success('Fee assigned successfully');
        setIsCreateOpen(false);
        loadData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign fee');
    }
  };

  // Delete fee record permanently
  const handleConfirmDelete = async () => {
    if (!feeToDelete) return;
    setIsDeleting(true);
    try {
      // Calls backend DELETE endpoint (both /fees/:id and /v1/fees/:id work)
      const res = await api.delete(`/fees/${feeToDelete._id}`);
      if (res.data.success) {
        // Immediately remove row from local state without full page reload
        setFees((prev) => prev.filter((f) => f._id !== feeToDelete._id));
        toast.success('Fee record deleted successfully.');
        setIsDeleteOpen(false);
        setFeeToDelete(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete fee record');
    } finally {
      setIsDeleting(false);
    }
  };

  // Trigger browser print
  const handlePrintReceipt = () => {
    window.print();
  };

  // Extract latest payment details from receiptFee
  const latestPayment = receiptFee?.payments && receiptFee.payments.length > 0
    ? receiptFee.payments[receiptFee.payments.length - 1]
    : null;

  const receiptNumber = latestPayment?.receiptNo || (receiptFee ? `REC-${receiptFee._id.slice(-6).toUpperCase()}` : 'REC-000000');
  const paymentDate = latestPayment?.date
    ? new Date(latestPayment.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : receiptFee?.createdAt
    ? new Date(receiptFee.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Fee & Revenue Management
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Track student fee collections, overdue defaulters, and automated digital receipts
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] bg-white dark:bg-[#161A26] hover:bg-gray-50 dark:hover:bg-[#1C2130] text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors flex items-center space-x-2"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            <span>Export Defaulters</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (students.length > 0) {
                const firstStu = students[0];
                const stuClassId = firstStu.classId?._id || firstStu.classId || classes[0]?._id;
                const matchedClass = classes.find((c) => c._id === stuClassId);
                setNewFee((prev) => ({
                  ...prev,
                  studentId: firstStu._id,
                  classId: stuClassId,
                  totalAmount: matchedClass?.courseFee || 30000
                }));
              }
              setIsCreateOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Assign Fee</span>
          </button>
        </div>
      </div>

      {/* Fee Ledger Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-gray-500 font-medium">Total Expected Course Fees</div>
          <div className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1 font-mono">
            ₹ {(feeSummary.totalExpected || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-gray-500 font-medium">Total Fee Collected</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
            ₹ {(feeSummary.totalCollected || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-gray-500 font-medium">Total Pending Balance Due</div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 font-mono">
            ₹ {(feeSummary.totalPendingDue || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-gray-500 font-medium">Overdue Amount</div>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1 font-mono">
            ₹ {(feeSummary.totalOverdue || 0).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student name or roll no..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
          />
        </div>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
          <option value="Due">Due</option>
          <option value="Overdue">Overdue</option>
        </select>

        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-3 py-2 text-xs bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-700 dark:text-gray-300 focus:outline-none"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Fees Table */}
      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
              <tr>
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-4">Fee Structure</th>
                <th className="py-3.5 px-4">Total Amount</th>
                <th className="py-3.5 px-4">Paid</th>
                <th className="py-3.5 px-4">Balance Due</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-gray-400">
                    Loading fee records...
                  </td>
                </tr>
              ) : fees.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-gray-400">
                    No fee records found.
                  </td>
                </tr>
              ) : (
                fees.map((fee) => (
                  <tr key={fee._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="py-3 px-5 font-semibold text-gray-900 dark:text-white">
                      <div>{fee.studentId?.userId?.name || 'Student'}</div>
                      <div className="text-[10px] text-gray-400 font-mono">
                        {fee.studentId?.rollNo || 'N/A'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                      <div>{fee.feeType}</div>
                      <div className="text-[10px] text-gray-400">{fee.term}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-gray-800 dark:text-gray-200">
                      ₹ {fee.totalAmount?.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                      ₹ {fee.paidAmount?.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 font-mono text-rose-600 dark:text-rose-400 font-semibold">
                      ₹ {fee.dueAmount?.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={fee.status} />
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        {/* Quick Record Payment button */}
                        {fee.dueAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedFee(fee);
                              setPaymentAmount(fee.dueAmount || '');
                              setIsPaymentOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-black dark:bg-white text-white dark:text-black font-semibold text-[11px] hover:opacity-90 transition-opacity"
                          >
                            Record Pay
                          </button>
                        )}

                        {/* 1. Digital Receipt Button / Icon */}
                        <button
                          type="button"
                          onClick={() => {
                            setReceiptFee(fee);
                            setIsReceiptOpen(true);
                          }}
                          title="View Digital Receipt"
                          className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                        </button>

                        {/* 2. Delete (Trash) Button / Icon */}
                        <button
                          type="button"
                          onClick={() => {
                            setFeeToDelete(fee);
                            setIsDeleteOpen(true);
                          }}
                          title="Delete Fee Record"
                          className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          DIGITAL FEE RECEIPT MODAL
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isReceiptOpen}
        onClose={() => {
          setIsReceiptOpen(false);
          setReceiptFee(null);
        }}
        title="Digital Fee Receipt"
        maxWidth="max-w-2xl"
      >
        {receiptFee && (
          <div className="space-y-5">
            {/* Printable Receipt Container */}
            <div
              id="printable-receipt"
              className="bg-white dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-6 shadow-sm space-y-6 text-gray-900 dark:text-white"
            >
              {/* Receipt Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-gray-200 dark:border-[#1F2433] gap-4">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-md">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold tracking-tight text-gray-900 dark:text-white">
                      ASMS ACADEMY
                    </h2>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      Advanced Student Management System • Official Fee Receipt
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-lg bg-gray-100 dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433]">
                    <span className="text-[10px] uppercase font-bold text-gray-500">Receipt No:</span>
                    <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {receiptNumber}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1 flex items-center sm:justify-end space-x-1">
                    <Calendar className="w-3 h-3" />
                    <span>Date: {paymentDate}</span>
                  </div>
                </div>
              </div>

              {/* Student Info & Payment Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50/80 dark:bg-[#161A26] border border-gray-100 dark:border-[#1F2433]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                    Student Details
                  </span>
                  <div className="font-bold text-sm text-gray-900 dark:text-white">
                    {receiptFee.studentId?.userId?.name || 'Student'}
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                    Roll No: <span className="font-mono font-medium">{receiptFee.studentId?.rollNo || 'N/A'}</span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300">
                    Class & Section:{' '}
                    <span className="font-medium">
                      {receiptFee.classId?.name || 'Class'} ({receiptFee.studentId?.section || 'A'})
                    </span>
                  </div>
                </div>

                <div className="sm:text-right flex flex-col sm:items-end justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
                      Payment Status
                    </span>
                    <StatusBadge status={receiptFee.status} />
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Payment Mode:{' '}
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {latestPayment?.mode || (receiptFee.paidAmount > 0 ? 'Online' : 'Pending')}
                    </span>
                    {latestPayment?.refNo && (
                      <span className="block text-[10px] font-mono text-gray-400">
                        Ref: {latestPayment.refNo}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Fee Breakdown Table */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                  Fee Structure Particulars
                </span>
                <div className="rounded-xl border border-gray-200 dark:border-[#1F2433] overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-100/70 dark:bg-[#11141D] text-gray-500 font-semibold border-b border-gray-200 dark:border-[#1F2433]">
                      <tr>
                        <th className="py-2.5 px-4">Description</th>
                        <th className="py-2.5 px-4">Academic Term</th>
                        <th className="py-2.5 px-4 text-right">Invoiced (INR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      <tr>
                        <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                          {receiptFee.feeType}
                        </td>
                        <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                          {receiptFee.term}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                          ₹ {receiptFee.totalAmount?.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Amount Summary Cards */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#161A26] border border-gray-100 dark:border-[#1F2433] text-center">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase block">Total Amount</span>
                  <span className="text-sm font-bold font-mono text-gray-900 dark:text-white">
                    ₹ {receiptFee.totalAmount?.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 text-center">
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase block">Amount Paid</span>
                  <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    ₹ {receiptFee.paidAmount?.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-center">
                  <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase block">Balance Due</span>
                  <span className="text-sm font-bold font-mono text-rose-600 dark:text-rose-400">
                    ₹ {receiptFee.dueAmount?.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Payment History Log (if any payment records exist) */}
              {receiptFee.payments && receiptFee.payments.length > 0 && (
                <div className="pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
                    Payment Transaction History
                  </span>
                  <div className="space-y-1.5">
                    {receiptFee.payments.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-[#161A26] text-xs border border-gray-100 dark:border-[#1F2433]"
                      >
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{p.mode}</span>
                          <span className="text-[10px] text-gray-400 font-mono">({p.refNo || 'TXN'})</span>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className="text-[11px] text-gray-400">
                            {new Date(p.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                          </span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            +₹ {p.amount?.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Receipt Footer Disclaimer & Security Stamp */}
              <div className="pt-4 border-t border-gray-200 dark:border-[#1F2433] flex flex-col sm:flex-row items-center justify-between text-xs text-gray-400 gap-3">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Computer-generated official receipt. No physical signature required.</span>
                </div>
                <div className="text-[10px] font-mono text-gray-400 uppercase">
                  ASMS-ACCOUNTS-VERIFIED
                </div>
              </div>
            </div>

            {/* Modal Bottom Actions (Print, Download PDF, Close) */}
            <div className="no-print flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsReceiptOpen(false);
                  setReceiptFee(null);
                }}
                className="px-4 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold text-gray-600 dark:text-gray-300 transition-colors"
              >
                Close
              </button>

              <div className="flex items-center space-x-2.5">
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(receiptFee._id, receiptFee.studentId?.userId?.name)}
                  className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center space-x-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF Receipt</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintReceipt}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Download Receipt</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          DELETE FEE CONFIRMATION MODAL
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => {
          if (!isDeleting) {
            setIsDeleteOpen(false);
            setFeeToDelete(null);
          }
        }}
        title="Confirm Fee Deletion"
        maxWidth="max-w-md"
      >
        {feeToDelete && (
          <div className="space-y-4 text-xs">
            <div className="flex items-start space-x-3.5 p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-rose-900 dark:text-rose-200">Permanent Deletion</h4>
                <p className="text-xs text-rose-700 dark:text-rose-300 mt-1 leading-relaxed">
                  Are you sure you want to delete this fee record for{' '}
                  <strong className="font-bold text-rose-950 dark:text-white">
                    {feeToDelete.studentId?.userId?.name || 'this student'}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            {/* Fee Record Summary Preview */}
            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Student Name:</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {feeToDelete.studentId?.userId?.name || 'Student'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Roll Number:</span>
                <span className="font-mono text-gray-700 dark:text-gray-300">
                  {feeToDelete.studentId?.rollNo || 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Fee Structure:</span>
                <span className="text-gray-700 dark:text-gray-300">
                  {feeToDelete.feeType} ({feeToDelete.term})
                </span>
              </div>
              <div className="flex justify-between border-t border-gray-200 dark:border-[#1F2433] pt-2">
                <span className="text-gray-500">Total Invoiced:</span>
                <span className="font-mono font-bold text-gray-900 dark:text-white">
                  ₹ {feeToDelete.totalAmount?.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Balance Due:</span>
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                  ₹ {feeToDelete.dueAmount?.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-3 pt-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setIsDeleteOpen(false);
                  setFeeToDelete(null);
                }}
                className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center space-x-1.5 shadow-sm transition-colors disabled:opacity-50"
              >
                {isDeleting ? (
                  <span>Deleting...</span>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Record</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Record Payment Modal */}
      <Modal isOpen={isPaymentOpen} onClose={() => setIsPaymentOpen(false)} title="Record Fee Payment">
        <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Student</label>
            <input
              type="text"
              readOnly
              value={`${selectedFee?.studentId?.userId?.name || 'Student'} (${selectedFee?.studentId?.rollNo || ''})`}
              className="w-full px-3 py-2 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-300"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">
                Payment Amount (INR) — Max ₹{(selectedFee?.dueAmount || 0).toLocaleString('en-IN')}
              </label>
              <input
                type="number"
                min="1"
                max={selectedFee?.dueAmount || undefined}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              >
                <option value="UPI">UPI / GPay / PhonePe</option>
                <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                <option value="Cash">Cash Receipt</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Transaction Ref / Cheque No.</label>
            <input
              type="text"
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder="e.g. UPI-99882211"
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setIsPaymentOpen(false)}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold"
            >
              Confirm Payment & Issue Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Fee Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Assign New Fee Structure">
        <form onSubmit={handleCreateFee} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Select Student</label>
            <select
              value={newFee.studentId}
              onChange={(e) => {
                const stu = students.find((s) => s._id === e.target.value);
                const stuClassId = stu?.classId?._id || stu?.classId || newFee.classId;
                const matchedClass = classes.find((c) => c._id === stuClassId);
                setNewFee({
                  ...newFee,
                  studentId: e.target.value,
                  classId: stuClassId,
                  totalAmount: matchedClass?.courseFee || newFee.totalAmount
                });
              }}
              required
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            >
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.userId?.name} ({s.rollNo}) — {s.classId?.name || 'Class'}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Fee Type</label>
              <select
                value={newFee.feeType}
                onChange={(e) => setNewFee({ ...newFee, feeType: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              >
                <option value="Semester Fee">Semester Fee</option>
                <option value="Tuition Fee">Tuition Fee</option>
                <option value="Exam Fee">Exam Fee</option>
                <option value="Library Fee">Library Fee</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Total Fee Amount (INR)</label>
              <input
                type="number"
                value={newFee.totalAmount}
                onChange={(e) => setNewFee({ ...newFee, totalAmount: Number(e.target.value) })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Term</label>
              <input
                type="text"
                value={newFee.term}
                onChange={(e) => setNewFee({ ...newFee, term: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Due Date</label>
              <input
                type="date"
                value={newFee.dueDate}
                onChange={(e) => setNewFee({ ...newFee, dueDate: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold"
            >
              Assign Fee
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FeesPage;
