import React from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Layouts
import { PublicLayout } from '../layouts/PublicLayout';
import { CitizenLayout } from '../layouts/CitizenLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { StaffLayout } from '../layouts/StaffLayout';
import { ProtectedRoute } from './ProtectedRoute';

// Public Pages
import { LandingPage } from '../pages/public/LandingPage';
import { ExplorePage } from '../pages/public/ExplorePage';
import { MapPage } from '../pages/public/MapPage';
import { IssueDetailPage } from '../pages/public/IssueDetailPage';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';

// Citizen Pages
import { CitizenDashboard } from '../pages/citizen/CitizenDashboard';
import { ReportIssuePage } from '../pages/citizen/ReportIssuePage';
import { MyComplaintsPage } from '../pages/citizen/MyComplaintsPage';
import { CitizenComplaintDetailPage } from '../pages/citizen/CitizenComplaintDetailPage';
import { CitizenNotificationsPage } from '../pages/citizen/CitizenNotificationsPage';
import { CitizenProfilePage } from '../pages/citizen/CitizenProfilePage';

// Admin Pages
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import { AdminComplaintsPage } from '../pages/admin/AdminComplaintsPage';
import { AdminComplaintDetailPage } from '../pages/admin/AdminComplaintDetailPage';
import { AdminAssignmentsPage } from '../pages/admin/AdminAssignmentsPage';
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage';
import { AdminDepartmentsPage } from '../pages/admin/AdminDepartmentsPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';
import { AdminAuditLogsPage } from '../pages/admin/AdminAuditLogsPage';
import { AdminAnalyticsPage } from '../pages/admin/AdminAnalyticsPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';

// Staff Pages
import { StaffDashboard } from '../pages/staff/StaffDashboard';
import { StaffAssignedIssuesPage } from '../pages/staff/StaffAssignedIssuesPage';
import { StaffIssueDetailPage } from '../pages/staff/StaffIssueDetailPage';
import { StaffProfilePage } from '../pages/staff/StaffProfilePage';
import { StaffNotificationsPage } from '../pages/staff/StaffNotificationsPage';

// Redirect helpers: Ensure authenticated citizens always stay inside the Citizen Portal
const CitizenPublicRedirect: React.FC<{ to: string; children: React.ReactElement }> = ({ to, children }) => {
  const { user, isAuthenticated } = useAuth();
  if (isAuthenticated && user?.role === 'citizen') {
    return <Navigate to={to} replace />;
  }
  return children;
};

const CitizenIssueRedirect: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { id } = useParams<{ id: string }>();
  if (isAuthenticated && user?.role === 'citizen' && id) {
    return <Navigate to={`/citizen/issues/${id}`} replace />;
  }
  return <IssueDetailPage />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes with PublicLayout */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route 
          path="/explore" 
          element={
            <CitizenPublicRedirect to="/citizen/explore">
              <ExplorePage />
            </CitizenPublicRedirect>
          } 
        />
        <Route 
          path="/feed" 
          element={
            <CitizenPublicRedirect to="/citizen/explore">
              <ExplorePage />
            </CitizenPublicRedirect>
          } 
        />
        <Route 
          path="/map" 
          element={
            <CitizenPublicRedirect to="/citizen/map">
              <MapPage />
            </CitizenPublicRedirect>
          } 
        />
        <Route path="/issues/:id" element={<CitizenIssueRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/report" element={<Navigate to="/citizen/report" replace />} />
      </Route>

      {/* Citizen Portal Routes: STRICTLY role = 'citizen' */}
      <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
        <Route path="/citizen" element={<CitizenLayout />}>
          <Route index element={<Navigate to="/citizen/dashboard" replace />} />
          <Route path="dashboard" element={<CitizenDashboard />} />
          <Route path="report" element={<ReportIssuePage />} />
          <Route path="complaints" element={<MyComplaintsPage />} />
          <Route path="complaints/:id" element={<CitizenComplaintDetailPage />} />
          <Route path="notifications" element={<CitizenNotificationsPage />} />
          <Route path="profile" element={<CitizenProfilePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="map" element={<MapPage />} />
          <Route path="issues/:id" element={<IssueDetailPage />} />
        </Route>
      </Route>

      {/* Admin Portal Routes: STRICTLY role = 'admin' */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="complaints" element={<AdminComplaintsPage />} />
          <Route path="complaints/:id" element={<AdminComplaintDetailPage />} />
          <Route path="assignments" element={<AdminAssignmentsPage />} />
          <Route path="departments" element={<AdminDepartmentsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>

      {/* Staff Portal Routes: STRICTLY role = 'staff' */}
      <Route element={<ProtectedRoute allowedRoles={['staff']} />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route index element={<Navigate to="/staff/dashboard" replace />} />
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="assigned-issues" element={<StaffAssignedIssuesPage />} />
          <Route path="issues/:id" element={<StaffIssueDetailPage />} />
          <Route path="notifications" element={<StaffNotificationsPage />} />
          <Route path="profile" element={<StaffProfilePage />} />
        </Route>
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
