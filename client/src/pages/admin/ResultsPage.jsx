import React, { useState, useEffect } from 'react';
import api from '../../api/axiosClient';
import Modal from '../../components/common/Modal';
import { Award, Download, Plus, Search, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

const ResultsPage = () => {
  const [results, setResults] = useState([]);
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isEnterOpen, setIsEnterOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [marksList, setMarksList] = useState([]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [resRes, exRes, stuRes, subRes] = await Promise.all([
        api.get('/results'),
        api.get('/exams'),
        api.get('/students', { params: { limit: 100 } }),
        api.get('/subjects')
      ]);

      if (resRes.data.success) setResults(resRes.data.data);
      if (exRes.data.success) setExams(exRes.data.data);
      if (stuRes.data.success) setStudents(stuRes.data.data);
      if (subRes.data.success) setSubjects(subRes.data.data);
    } catch (err) {
      toast.error('Failed to load results');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const populateMarksForStudent = (studentId) => {
    const student = students.find((s) => s._id === studentId);
    const studentClassId = student?.classId?._id || student?.classId;
    const classSubjects = subjects.filter((s) => {
      const subClassId = s.classId?._id || s.classId;
      return subClassId && studentClassId && subClassId.toString() === studentClassId.toString();
    });

    const relevantSubjects = classSubjects.length > 0 ? classSubjects : subjects.slice(0, 5);
    const initialMarks = relevantSubjects.map((s) => ({
      subjectId: s._id,
      subjectName: s.name,
      maxMarks: 100,
      marksObtained: 75
    }));
    setMarksList(initialMarks);
  };

  const handleOpenEnterModal = () => {
    const initialExam = exams.length > 0 ? exams[0]._id : '';
    const initialStudent = students.length > 0 ? students[0]._id : '';
    setSelectedExamId(initialExam);
    setSelectedStudentId(initialStudent);

    if (initialStudent) {
      populateMarksForStudent(initialStudent);
    }
    setIsEnterOpen(true);
  };

  const handleMarksChange = (idx, val) => {
    const copy = [...marksList];
    copy[idx].marksObtained = Number(val);
    setMarksList(copy);
  };

  const handleSaveResult = async (e) => {
    e.preventDefault();
    try {
      const selectedStudent = students.find((s) => s._id === selectedStudentId);
      const res = await api.post('/results', {
        examId: selectedExamId,
        studentId: selectedStudentId,
        classId: selectedStudent?.classId?._id || selectedStudent?.classId,
        marks: marksList
      });

      if (res.data.success) {
        toast.success('Marks recorded & grades calculated');
        setIsEnterOpen(false);
        loadData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save marks');
    }
  };

  const handleDownloadReportCard = async (resultId, studentName) => {
    try {
      const res = await api.get(`/results/${resultId}/report-card`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ReportCard_${studentName || 'Student'}.pdf`;
      a.click();
      toast.success('Report card downloaded');
    } catch (err) {
      toast.error('Failed to download report card');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Results & Report Cards
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Grade ledger, percentage calculation, academic ranks, and official PDF report cards
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenEnterModal}
          className="px-4 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:opacity-90 text-xs font-bold transition-opacity flex items-center space-x-2 shadow-sm w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Enter Student Marks</span>
        </button>
      </div>

      <div className="bg-white dark:bg-[#161A26] border border-gray-200 dark:border-[#1F2433] rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50/70 dark:bg-[#11141D] border-b border-gray-100 dark:border-[#1F2433] text-gray-400 text-[11px] font-semibold uppercase">
              <tr>
                <th className="py-3.5 px-5">Student</th>
                <th className="py-3.5 px-4">Examination</th>
                <th className="py-3.5 px-4">Score</th>
                <th className="py-3.5 px-4">Percentage</th>
                <th className="py-3.5 px-4">Grade</th>
                <th className="py-3.5 px-4">Rank</th>
                <th className="py-3.5 px-5 text-right">Report Card</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-gray-400">Loading results...</td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-10 text-gray-400">No results recorded yet.</td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr key={r._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/20 transition-colors">
                    <td className="py-3 px-5 font-semibold text-gray-900 dark:text-white">
                      <div>{r.studentId?.userId?.name || 'Student'}</div>
                      <div className="text-[10px] text-gray-400 font-mono">{r.studentId?.rollNo}</div>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300">
                      {r.examId?.name || 'Semester Exam'}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-gray-800 dark:text-gray-200">
                      {r.marksObtained} / {r.totalMarks}
                    </td>
                    <td className="py-3 px-4 font-semibold text-blue-600 dark:text-blue-400">
                      {r.percentage}%
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        {r.grade}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-purple-600 dark:text-purple-400">
                      #{r.rank || 1}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadReportCard(r._id, r.studentId?.userId?.name)}
                        className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#1F2433] hover:bg-gray-50 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors inline-flex items-center space-x-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-gray-400" />
                        <span>Download PDF</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isEnterOpen} onClose={() => setIsEnterOpen(false)} title="Enter Student Marks" maxWidth="max-w-md">
        <form onSubmit={handleSaveResult} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1">Select Exam</label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            >
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>{ex.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium mb-1">Select Student</label>
            <select
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                populateMarksForStudent(e.target.value);
              }}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-xl text-gray-900 dark:text-white"
            >
              {students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.userId?.name} ({s.rollNo})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="font-semibold text-gray-700 dark:text-gray-300">Marks per Paper (Max 100):</div>
            {marksList.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between space-x-3">
                <span className="truncate text-gray-800 dark:text-gray-200 font-medium flex-1">
                  {item.subjectName}
                </span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={item.marksObtained}
                  onChange={(e) => handleMarksChange(idx, e.target.value)}
                  className="w-20 px-2 py-1.5 bg-gray-50 dark:bg-[#0C0E14] border border-gray-200 dark:border-[#1F2433] rounded-lg text-center font-mono font-bold"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={() => setIsEnterOpen(false)}
              className="px-4 py-2 rounded-xl text-gray-600 dark:text-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-semibold"
            >
              Compute & Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ResultsPage;
