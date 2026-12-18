import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminProvider, useAdmin } from './AdminContext';
import AdminLayout from './components/AdminLayout';
import AdminLogin from './pages/AdminLogin';
import DashboardPage from './pages/DashboardPage';
import ProjectsManager from './pages/ProjectsManager';
import CataloguesManager from './pages/CataloguesManager';
import ServicesManager from './pages/ServicesManager';
import AboutManager from './pages/AboutManager';
import EnquiriesManager from './pages/EnquiriesManager';
import SettingsManager from './pages/SettingsManager';
import ProfileAndLogs from './pages/ProfileAndLogs';

function ProtectedRoute({ children }) {
  const { admin, loading } = useAdmin();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Verifying admin session...
      </div>
    );
  }
  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

export default function AdminRouter() {
  return (
    <AdminProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="projects" element={<ProjectsManager />} />
          <Route path="catalogues" element={<CataloguesManager />} />
          <Route path="services" element={<ServicesManager />} />
          <Route path="about" element={<AboutManager />} />
          <Route path="enquiries" element={<EnquiriesManager />} />
          <Route path="settings" element={<SettingsManager />} />
          <Route path="activity" element={<ProfileAndLogs />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminProvider>
  );
}
