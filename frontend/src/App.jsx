import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import {
  AdminRoute,
  ProtectedRoute,
  PublicOnlyRoute,
} from './components/auth/RouteGuards'
import { AppStateProvider } from './context/AppStateContext'
import { AuthProvider } from './context/AuthContext'
import MainLayout from './layouts/MainLayout'
import AnomalyDetectionPage from './pages/AnomalyDetection/AnomalyDetectionPage'
import LoginPage from './pages/Auth/LoginPage'
import RegisterPage from './pages/Auth/RegisterPage'
import OverviewDashboard from './pages/Dashboard/OverviewDashboard'
import ExplainabilityPage from './pages/Explainability/ExplainabilityPage'
import FailurePredictionPage from './pages/FailurePrediction/FailurePredictionPage'
import HistoryPage from './pages/History/HistoryPage'
import MachineDetailsPage from './pages/MachineDetails/MachineDetailsPage'
import MachinesPage from './pages/Machines/MachinesPage'
import MaintenancePage from './pages/Maintenance/MaintenancePage'
import ModelPerformancePage from './pages/ModelPerformance/ModelPerformancePage'
import ReportsPage from './pages/Reports/ReportsPage'
import RulPage from './pages/RUL/RulPage'
import SensorsPage from './pages/Sensors/SensorsPage'
import SettingsPage from './pages/Settings/SettingsPage'
import UserManagementPage from './pages/Users/UserManagementPage'

function ProtectedAppShell({ children }) {
  return (
    <ProtectedRoute>
      <MainLayout>{children}</MainLayout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppStateProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedAppShell>
                  <OverviewDashboard />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/machines"
              element={
                <ProtectedAppShell>
                  <MachinesPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/machines/:id"
              element={
                <ProtectedAppShell>
                  <MachineDetailsPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/sensors"
              element={
                <ProtectedAppShell>
                  <SensorsPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/failure-prediction"
              element={
                <ProtectedAppShell>
                  <FailurePredictionPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/anomaly-detection"
              element={
                <ProtectedAppShell>
                  <AnomalyDetectionPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/rul"
              element={
                <ProtectedAppShell>
                  <RulPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/explainability"
              element={
                <ProtectedAppShell>
                  <ExplainabilityPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/maintenance"
              element={
                <ProtectedAppShell>
                  <MaintenancePage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedAppShell>
                  <HistoryPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedAppShell>
                  <ReportsPage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/model-performance"
              element={
                <ProtectedAppShell>
                  <ModelPerformancePage />
                </ProtectedAppShell>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedAppShell>
                  <AdminRoute>
                    <UserManagementPage />
                  </AdminRoute>
                </ProtectedAppShell>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedAppShell>
                  <SettingsPage />
                </ProtectedAppShell>
              }
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AppStateProvider>
    </AuthProvider>
  )
}
