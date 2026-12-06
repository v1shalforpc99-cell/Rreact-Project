import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import { CreditCard, Download, CheckCircle, Clock } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import toast from 'react-hot-toast';

const StudentFeesPage = () => {
  const [feeSummary, setFeeSummary] = useState(null);
  const [feeRecords, setFeeRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState('');

  const fetchFees = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/fees/student/me');
      if (res.data.success) {
        setFeeSummary(res.data.summary);
        setFeeRecords(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load fee ledger');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const handleDownload = async (feeId) => {
    setDownloadingId(feeId);
    try {
      const res = await api.get(`/fees/${feeId}/receipt`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Fee_Receipt_${feeId.slice(-6)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      toast.success('Receipt downloaded');
    } catch (err) {
      toast.error('Download failed');
    } finally {
      setDownloadingId('');
    }
  };

  const summary = feeSummary || {
    totalFee: 0,
    paidAmount: 0,
    dueAmount: 0,
    overdue: 0,
    paidPercentage: 0
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Fee Invoices & Payments
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Review semester fee invoices, payment receipts, and download official records
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Total Course Fee</div>
          <div className="text-2xl font-extrabold text-gray-900 dark:text-white">₹ {summary.totalFee.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-gray-400 mt-1">Current Academic Term</div>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Paid Amount</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">₹ {summary.paidAmount.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-emerald-600 font-medium mt-1">{summary.paidPercentage}% Settled</div>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Due Amount</div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">₹ {summary.dueAmount.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-gray-400 mt-1">{summary.dueAmount > 0 ? 'Remaining balance' : 'All dues cleared'}</div>
        </div>

        <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl p-5 shadow-sm">
          <div className="text-xs text-gray-500 mb-1">Overdue Amount</div>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">₹ {summary.overdue.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-rose-500 font-semibold mt-1">{summary.overdue > 0 ? 'Immediate action required' : 'No overdue fees'}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">Fee Invoices & Receipts</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
              <tr>
                <th className="py-3.5 px-5">Fee Type</th>
                <th className="py-3.5 px-4">Term</th>
                <th className="py-3.5 px-4">Invoiced (INR)</th>
                <th className="py-3.5 px-4">Paid (INR)</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {feeRecords.map((fee) => (
                <tr key={fee._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20">
                  <td className="py-3 px-5 font-semibold text-gray-900 dark:text-white">{fee.feeType}</td>
                  <td className="py-3 px-4 text-gray-500">{fee.term}</td>
                  <td className="py-3 px-4 font-mono font-medium">₹ {fee.totalAmount?.toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    ₹ {fee.paidAmount?.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 text-gray-500">{new Date(fee.dueDate).toLocaleDateString()}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={fee.status} />
                  </td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDownload(fee._id)}
                      disabled={downloadingId === fee._id}
                      className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors inline-flex items-center space-x-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-gray-500" />
                      <span>{downloadingId === fee._id ? 'Downloading...' : 'Receipt PDF'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentFeesPage;
