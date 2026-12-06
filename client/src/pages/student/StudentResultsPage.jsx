import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import { Award, Download, BookOpen, Star } from 'lucide-react';
import toast from 'react-hot-toast';

const StudentResultsPage = () => {
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState('');

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const res = await api.get('/results/student/me');
        if (res.data.success) {
          setResults(res.data.data);
        }
      } catch (err) {
        toast.error('Failed to load exam results');
      } finally {
        setIsLoading(false);
      }
    };
    fetchResults();
  }, []);

  const handleDownload = async (resultId) => {
    setDownloadingId(resultId);
    try {
      const res = await api.get(`/results/${resultId}/report-card`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Academic_Report_Card_${resultId.slice(-6)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      toast.success('Report card downloaded');
    } catch (err) {
      toast.error('Failed to download report card');
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Examination Results & Grades
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Review subject-wise marks cards, academic rank, and download signed performance reports
        </p>
      </div>

      <div className="space-y-6">
        {isLoading ? (
          <div className="text-center py-12 text-gray-400 text-xs">Loading performance data...</div>
        ) : results.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-xs">No exam results published yet.</div>
        ) : (
          results.map((res) => (
            <div
              key={res._id}
              className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-3xl p-6 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-gray-100 dark:border-gray-800 gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-gray-900 dark:text-white">{res.examId?.name}</h3>
                    <div className="text-xs text-gray-500">{res.classId?.name} • Term: {res.examId?.term || 'Mid-Term'}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <div className="text-xs text-gray-400">Final Grade</div>
                    <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">{res.grade}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-400">Score</div>
                    <div className="text-xl font-black text-blue-600 dark:text-blue-400">{res.percentage}%</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownload(res._id)}
                    disabled={downloadingId === res._id}
                    className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold text-xs hover:opacity-90 transition-opacity flex items-center space-x-2"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingId === res._id ? 'Generating...' : 'Download Report Card'}</span>
                  </button>
                </div>
              </div>

              {/* Subject Table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                {res.marks?.map((m, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-2xl bg-gray-50 dark:bg-[#11141D] border border-gray-100 dark:border-[#1F2433] flex flex-col justify-between"
                  >
                    <div className="text-xs font-semibold text-gray-900 dark:text-white mb-1 truncate">
                      {m.subjectName}
                    </div>
                    <div className="flex items-baseline justify-between mt-2">
                      <span className="text-lg font-mono font-extrabold text-gray-800 dark:text-gray-200">
                        {m.marksObtained}
                        <span className="text-xs text-gray-400 font-normal"> / {m.maxMarks || 100}</span>
                      </span>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        {m.grade}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {res.remarks && (
                <div className="text-xs text-gray-500 italic bg-gray-50 dark:bg-[#11141D] p-3 rounded-xl border border-gray-100 dark:border-[#1F2433]">
                  Remarks: {res.remarks}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default StudentResultsPage;
