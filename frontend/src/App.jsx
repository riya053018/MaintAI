import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppStateProvider } from './context/AppStateContext'
import MainLayout from './layouts/MainLayout'
import AnomalyDetectionPage from './pages/AnomalyDetection/AnomalyDetectionPage'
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

export default function App() {
  return (
    <AppStateProvider>
      <BrowserRouter>
        <MainLayout>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<OverviewDashboard />} />
            <Route path="/machines" element={<MachinesPage />} />
            <Route path="/machines/:id" element={<MachineDetailsPage />} />
            <Route path="/sensors" element={<SensorsPage />} />
            <Route path="/failure-prediction" element={<FailurePredictionPage />} />
            <Route path="/anomaly-detection" element={<AnomalyDetectionPage />} />
            <Route path="/rul" element={<RulPage />} />
            <Route path="/explainability" element={<ExplainabilityPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/model-performance" element={<ModelPerformancePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </MainLayout>
      </BrowserRouter>
    </AppStateProvider>
  )
}
