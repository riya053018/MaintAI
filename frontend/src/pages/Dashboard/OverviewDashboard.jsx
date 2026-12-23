import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  FileBarChart2,
  Plus,
  RefreshCw,
  ServerCog,
  ShieldAlert,
  Upload,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import BackendStatusCard from '../../components/BackendStatusCard'
import ChartCard from '../../components/charts/ChartCard'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import { useBackendHealth } from '../../hooks/useBackendHealth'
import {
  getDashboardMachineStatus,
  getDashboardRecentActivity,
  getDashboardRecentAlerts,
  getDashboardSummary,
} from '../../services/api'

const PIE_COLORS = {
  Healthy: '#10b981',
  Warning: '#f59e0b',
  Critical: '#ef4444',
  Offline: '#64748b',
}

export default function OverviewDashboard() {
  const { health, loading: healthLoading, error: healthError, lastChecked, refresh: refreshHealth } = useBackendHealth()

  const [summary, setSummary] = useState(null)
  const [recentAlerts, setRecentAlerts] = useState([])
  const [machineStatus, setMachineStatus] = useState([])
  const [recentActivity, setRecentActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [sumData, alertData, statusData, activityData] = await Promise.all([
        getDashboardSummary(),
        getDashboardRecentAlerts(10),
        getDashboardMachineStatus(10),
        getDashboardRecentActivity(10),
      ])
      setSummary(sumData)
      setRecentAlerts(alertData)
      setMachineStatus(statusData)
      setRecentActivity(activityData)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to load live dashboard metrics from FastAPI/MySQL.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const distributionData = summary
    ? [
        { name: 'Healthy', value: summary.healthy_machines },
        { name: 'Warning', value: summary.warning_machines },
        { name: 'Critical', value: summary.critical_machines },
        { name: 'Offline', value: summary.offline_machines },
      ].filter((d) => d.value > 0)
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview Dashboard"
        subtitle="Live equipment health monitoring, alerts, and database-backed fleet metrics."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                loadDashboard()
                refreshHealth()
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/machines?add=true"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Machine
            </Link>
            <Link
              to="/sensors"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-blue-600" />
              Upload Sensor Data
            </Link>
            <Link
              to="/failure-prediction"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Activity className="h-4 w-4 text-blue-600" />
              Run Failure Prediction
            </Link>
            <Link
              to="/reports"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileBarChart2 className="h-4 w-4 text-blue-600" />
              View Reports
            </Link>
          </>
        }
      />

      {error && <ErrorState title="Dashboard Load Error" message={error} onRetry={loadDashboard} />}

      {loading && !summary ? (
        <LoadingState message="Loading live MySQL dashboard metrics..." />
      ) : (
        summary && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              title="Total Machines"
              value={summary.total_machines}
              subtitle="Registered in MySQL"
              icon={ServerCog}
              tone="blue"
            />
            <StatCard
              title="Healthy Machines"
              value={summary.healthy_machines}
              subtitle="Operating normally"
              icon={CheckCircle2}
              tone="green"
            />
            <StatCard
              title="At-Risk Machines"
              value={summary.warning_machines}
              subtitle="Warning status"
              icon={AlertTriangle}
              tone="amber"
            />
            <StatCard
              title="Critical Machines"
              value={summary.critical_machines}
              subtitle="Immediate inspection"
              icon={ShieldAlert}
              tone="red"
            />
            <StatCard
              title="Active Alerts"
              value={summary.active_alerts}
              subtitle={`${summary.pending_maintenance_tasks} pending tasks`}
              icon={BellRing}
              tone="amber"
            />
          </div>
        )
      )}

      <BackendStatusCard
        health={health}
        loading={healthLoading}
        error={healthError}
        lastChecked={lastChecked}
        onRefresh={refreshHealth}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          title="Machine Health Distribution"
          subtitle="Live MySQL fleet breakdown"
        >
          {distributionData.length === 0 ? (
            <EmptyState
              title="No machines registered yet"
              description="Add a machine in Machine Management to populate the live fleet distribution."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {distributionData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[entry.name] || '#64748b'}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={32} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Alerts</h3>
              <p className="text-xs text-slate-500">Latest alerts from MySQL</p>
            </div>
          </div>

          {recentAlerts.length === 0 ? (
            <EmptyState
              title="No alerts recorded"
              description="Alerts created by operators or predictive workflows will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Machine ID</th>
                    <th className="px-3 py-2.5">Alert Type</th>
                    <th className="px-3 py-2.5">Severity</th>
                    <th className="px-3 py-2.5">Created</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentAlerts.map((alert) => (
                    <tr key={alert.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono font-semibold text-slate-700">
                        <Link to={`/machines/${alert.machine_id}`} className="hover:text-blue-600 hover:underline">
                          #{alert.machine_id}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">{alert.alert_type}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={alert.severity} />
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">
                        {new Date(alert.created_at).toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={alert.status} showDot={false} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Machine Status Overview
              </h3>
              <p className="text-xs text-slate-500">Live asset status from MySQL</p>
            </div>
            <Link
              to="/machines"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage All Machines →
            </Link>
          </div>

          {machineStatus.length === 0 ? (
            <EmptyState
              title="No machines in database"
              description="Register your first machine to monitor its operational status."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Code</th>
                    <th className="px-3 py-2.5">Machine Name</th>
                    <th className="px-3 py-2.5">Location</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {machineStatus.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600">
                        {m.machine_code}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        <Link to={`/machines/${m.id}`} className="hover:text-blue-600 hover:underline">
                          {m.machine_name}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{m.location}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={m.operational_status} />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-500">
                        {new Date(m.updated_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Recent Activity</h3>
            <p className="text-xs text-slate-500">Latest predictions, alerts &amp; maintenance</p>
          </div>
          {recentActivity.length === 0 ? (
            <EmptyState
              title="No recent activity"
              description="Run a prediction, log an anomaly, or create a maintenance task."
            />
          ) : (
            <div className="space-y-3">
              {recentActivity.map((item, idx) => (
                <div
                  key={`${item.activity_type}-${item.reference_id}-${idx}`}
                  className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase text-blue-700">
                      {item.activity_type}
                    </span>
                    <span className="text-slate-400">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800">{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
