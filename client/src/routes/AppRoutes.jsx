import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoginPage } from '../pages/auth/LoginPage';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { StudentHostelPage } from '../pages/student/StudentHostelPage';
import { StudentAcademicsFeesPage } from '../pages/student/StudentAcademicsFeesPage';
import { HostelAdminDashboardPage } from '../pages/hostelAdmin/HostelAdminDashboardPage';
import { HostelOperationsPage } from '../pages/hostelAdmin/HostelOperationsPage';
import { HostelComplaintsReportsPage } from '../pages/hostelAdmin/HostelComplaintsReportsPage';
import { AcademicAdminDashboardPage } from '../pages/academicAdmin/AcademicAdminDashboardPage';
import { AcademicStructurePage } from '../pages/academicAdmin/AcademicStructurePage';
import { AcademicCoursesFeesPage } from '../pages/academicAdmin/AcademicCoursesFeesPage';
import { UnauthorizedPage } from '../pages/errors/UnauthorizedPage';
import { NotFoundPage } from '../pages/errors/NotFoundPage';
import { ROLES, ROLE_HOME_ROUTES } from '../utils/constants';
import { useAuth } from '../context/AuthContext';

function HomeRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={ROLE_HOME_ROUTES[user.role] || '/login'} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Student Routes */}
      <Route
        path="/student/*"
        element={
          <ProtectedRoute allowedRoles={[ROLES.STUDENT]}>
            <DashboardLayout>
              <Routes>
                <Route path="dashboard" element={<StudentDashboardPage />} />
                <Route path="academics" element={<StudentAcademicsFeesPage />} />
                <Route path="hostel" element={<StudentHostelPage />} />
                <Route path="*" element={<StudentDashboardPage />} />
              </Routes>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Hostel Admin Routes */}
      <Route
        path="/hostel-admin/*"
        element={
          <ProtectedRoute allowedRoles={[ROLES.HOSTEL_ADMIN]}>
            <DashboardLayout>
              <Routes>
                <Route path="dashboard" element={<HostelAdminDashboardPage />} />
                <Route path="operations" element={<HostelOperationsPage />} />
                <Route path="complaints" element={<HostelComplaintsReportsPage />} />
                <Route path="*" element={<HostelAdminDashboardPage />} />
              </Routes>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      {/* Academic Admin Routes */}
      <Route
        path="/academic-admin/*"
        element={
          <ProtectedRoute allowedRoles={[ROLES.ACADEMIC_ADMIN]}>
            <DashboardLayout>
              <Routes>
                <Route path="dashboard" element={<AcademicAdminDashboardPage />} />
                <Route path="students" element={<AcademicStructurePage />} />
                <Route path="courses-fees" element={<AcademicCoursesFeesPage />} />
                <Route path="*" element={<AcademicAdminDashboardPage />} />
              </Routes>
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}