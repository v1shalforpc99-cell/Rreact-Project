import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { BadgeProvider } from './context/BadgeContext';
import ProtectedRoute from './routes/ProtectedRoute';

// Layouts
import AdminLayout from './components/layout/AdminLayout';
import StudentLayout from './components/layout/StudentLayout';

// Auth Pages
import Login from './pages/auth/Login';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentsPage from './pages/admin/StudentsPage';
import TeachersPage from './pages/admin/TeachersPage';
import ClassesPage from './pages/admin/ClassesPage';
import SubjectsPage from './pages/admin/SubjectsPage';
import AttendancePage from './pages/admin/AttendancePage';
import FeesPage from './pages/admin/FeesPage';
import ExamsPage from './pages/admin/ExamsPage';
import ResultsPage from './pages/admin/ResultsPage';
import TimetablePage from './pages/admin/TimetablePage';
import NoticesPage from './pages/admin/NoticesPage';
import ReportsPage from './pages/admin/ReportsPage';
import TrashPage from './pages/admin/TrashPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';
import AdminHelpPage from './pages/admin/AdminHelpPage';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfilePage from './pages/student/StudentProfilePage';
import StudentAttendancePage from './pages/student/StudentAttendancePage';
import StudentFeesPage from './pages/student/StudentFeesPage';
import StudentResultsPage from './pages/student/StudentResultsPage';
import StudentTimetablePage from './pages/student/StudentTimetablePage';
import StudentNoticesPage from './pages/student/StudentNoticesPage';
import StudentHelpPage from './pages/student/StudentHelpPage';

const RootRedirect = () => {
  const { isAuthenticated, role, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={role === 'admin' || role === 'teacher' ? '/admin/dashboard' : '/student/dashboard'} replace />;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BadgeProvider>
          <Router>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3500,
                style: {
                  background: '#1E293B',
                  color: '#FFFFFF',
                  borderRadius: '12px',
                  fontSize: '13px'
                }
              }}
            />
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<Login />} />

              {/* Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="teachers" element={<ProtectedRoute allowedRoles={['admin']}><TeachersPage /></ProtectedRoute>} />
                <Route path="classes" element={<ClassesPage />} />
                <Route path="subjects" element={<SubjectsPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="fees" element={<ProtectedRoute allowedRoles={['admin']}><FeesPage /></ProtectedRoute>} />
                <Route path="exams" element={<ExamsPage />} />
                <Route path="results" element={<ResultsPage />} />
                <Route path="timetable" element={<TimetablePage />} />
                <Route path="notices" element={<NoticesPage />} />
                <Route path="reports" element={<ProtectedRoute allowedRoles={['admin']}><ReportsPage /></ProtectedRoute>} />
                <Route path="trash" element={<ProtectedRoute allowedRoles={['admin']}><TrashPage /></ProtectedRoute>} />
                <Route path="profile" element={<AdminProfilePage />} />
                <Route path="help" element={<AdminHelpPage />} />
              </Route>

              {/* Student Routes */}
              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/student/dashboard" replace />} />
                <Route path="dashboard" element={<StudentDashboard />} />
                <Route path="profile" element={<StudentProfilePage />} />
                <Route path="attendance" element={<StudentAttendancePage />} />
                <Route path="fees" element={<StudentFeesPage />} />
                <Route path="results" element={<StudentResultsPage />} />
                <Route path="timetable" element={<StudentTimetablePage />} />
                <Route path="notices" element={<StudentNoticesPage />} />
                <Route path="help" element={<StudentHelpPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </Router>
        </BadgeProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
