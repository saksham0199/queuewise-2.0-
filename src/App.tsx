import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import type { UserRole } from './types/queuewise';
import { AppShell } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import {
  ForgotPasswordPage,
  ResetPasswordPage,
  SignInPage,
  SignUpPage,
} from './pages/AuthPages';
import { PublicQueuePage } from './pages/PublicQueuePage';
import { StudentDashboard } from './pages/StudentDashboard';
import { ManagerDashboard } from './pages/ManagerDashboard';
import { FranchiseDashboard } from './pages/FranchiseDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ObservationsPage } from './pages/ObservationsPage';
import { AcademicModePage } from './pages/AcademicModePage';
import { ReportsPage } from './pages/ReportsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';

function defaultDashboardFor(role: UserRole): string {
  switch (role) {
    case 'student':
      return '/app/student';
    case 'canteen_manager':
      return '/app/manager';
    case 'franchise_owner':
      return '/app/franchise';
    case 'platform_admin':
      return '/app/admin';
  }
}

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/auth/signin" replace />;
  return <>{children}</>;
};

const RequireRole: React.FC<{ allowed: UserRole[]; children: React.ReactNode }> = ({
  allowed,
  children,
}) => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/auth/signin" replace />;
  if (!allowed.includes(currentUser.role)) {
    return <Navigate to={defaultDashboardFor(currentUser.role)} replace />;
  }
  return <>{children}</>;
};

const RoleIndexRedirect: React.FC = () => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/auth/signin" replace />;
  return <Navigate to={defaultDashboardFor(currentUser.role)} replace />;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth/signin" element={<SignInPage />} />
          <Route path="/auth/signup" element={<SignUpPage />} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
          <Route path="/q/:outletSlug" element={<PublicQueuePage />} />

          <Route
            path="/app"
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<RoleIndexRedirect />} />
            <Route
              path="student"
              element={
                <RequireRole allowed={['student', 'platform_admin']}>
                  <StudentDashboard />
                </RequireRole>
              }
            />
            <Route
              path="manager"
              element={
                <RequireRole allowed={['canteen_manager', 'franchise_owner']}>
                  <ManagerDashboard />
                </RequireRole>
              }
            />
            <Route
              path="franchise"
              element={
                <RequireRole allowed={['franchise_owner']}>
                  <FranchiseDashboard />
                </RequireRole>
              }
            />
            <Route
              path="admin"
              element={
                <RequireRole allowed={['platform_admin']}>
                  <AdminDashboard />
                </RequireRole>
              }
            />
            <Route
              path="ai"
              element={
                <RequireRole allowed={['canteen_manager', 'franchise_owner', 'platform_admin']}>
                  <AIAssistantPage />
                </RequireRole>
              }
            />
            <Route
              path="observations"
              element={
                <RequireRole allowed={['canteen_manager', 'franchise_owner', 'platform_admin']}>
                  <ObservationsPage />
                </RequireRole>
              }
            />
            <Route
              path="analytics"
              element={
                <RequireRole allowed={['canteen_manager', 'franchise_owner', 'platform_admin']}>
                  <AnalyticsPage />
                </RequireRole>
              }
            />
            <Route path="simulator" element={<SimulatorPage />} />
            <Route path="academic" element={<AcademicModePage />} />
            <Route
              path="reports"
              element={
                <RequireRole allowed={['canteen_manager', 'franchise_owner', 'platform_admin']}>
                  <ReportsPage />
                </RequireRole>
              }
            />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
