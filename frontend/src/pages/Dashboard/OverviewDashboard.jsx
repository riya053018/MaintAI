import {
  Activity,
  AlertTriangle,
  BellRing,
  CheckCircle2,
  FileBarChart2,
  Plus,
  ServerCog,
  ShieldAlert,
  Upload,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import BackendStatusCard from '../../components/BackendStatusCard'
import ChartCard from '../../components/charts/ChartCard'
import DemoBanner from '../../components/common/DemoBanner'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import StatusBadge from '../../components/common/StatusBadge'
import { useAppState } from '../../context/AppStateContext'
import { useBackendHealth } from '../../hooks/useBackendHealth'
import { DEMO_RECENT_ACTIVITY, HEALTH_TREND_DATA } from '../../utils/demoData'

const PIE_COLORS = {
  Healthy: '#10b981',
  Warning: '#f59e0b',
  Critical: '#ef4444',
}

export default function OverviewDashboard() {
  const { machines, alerts, preferences } = useAppState()
  const { health, loading, error, lastChecked, refresh } = useBackendHealth()

  const totalMachines = machines.length
  const healthyCount = machines.filter((m) => m.status === 'Healthy').length
  const warningCount = machines.filter((m) => m.status === 'Warning').length
  const criticalCount = machines.filter((m) => m.status === 'Critical').length
  const activeAlertsCount = alerts.filter((a) => a.status !== 'Resolved').length

  const distributionData = [
    { name: 'Healthy', value: healthyCount },
    { name: 'Warning', value: warningCount },
    { name: 'Critical', value: criticalCount },
  ].filter((d) => d.value > 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview Dashboard"
        subtitle="Centralized equipment health monitoring, alerts, and system readiness."
        badge="Demo Workspace"
        actions={
          <>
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

      {preferences.showDemoBanner && (
        <DemoBanner
          title="Demonstration Data"
          message="Fleet metrics, alerts, and historical trends shown below are frontend demonstration figures. The Backend Connectivity panel reflects the live Phase 1 FastAPI health endpoint."
        />
      )}

      {/* A. Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Machines"
          value={totalMachines}
          subtitle="Demo fleet assets"
          icon={ServerCog}
          tone="blue"
        />
        <StatCard
          title="Healthy Machines"
          value={healthyCount}
          subtitle="Operating normally"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="At-Risk Machines"
          value={warningCount}
          subtitle="Warning threshold"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          title="Critical Machines"
          value={criticalCount}
          subtitle="Immediate inspection"
          icon={ShieldAlert}
          tone="red"
        />
        <StatCard
          title="Active Alerts"
          value={activeAlertsCount}
          subtitle="Open or acknowledged"
          icon={BellRing}
          tone="amber"
        />
      </div>

      {/* Live Backend Status */}
      <BackendStatusCard
        health={health}
        loading={loading}
        error={error}
        lastChecked={lastChecked}
        onRefresh={refresh}
      />

      {/* B & C. Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          title="Machine Health Distribution"
          subtitle="Fleet breakdown by current status"
          badge="Demo Data"
        >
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
        </ChartCard>

        <ChartCard
          title="Machine Performance Trend"
          subtitle="7-day fleet average health score (%)"
          badge="Demo Data"
          className="lg:col-span-2"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={HEALTH_TREND_DATA}
                margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="healthFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="avgHealth"
                  name="Avg Health Score (%)"
                  stroke="#2563eb"
                  strokeWidth={2}
                  fill="url(#healthFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* D & F. Recent Alerts + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Alerts</h3>
              <p className="text-xs text-slate-500">Latest equipment threshold notifications (Demo)</p>
            </div>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              Demo Data
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Machine</th>
                  <th className="px-3 py-2.5">Alert Type</th>
                  <th className="px-3 py-2.5">Severity</th>
                  <th className="px-3 py-2.5">Date / Time</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-mono font-semibold text-slate-700">
                      <Link to={`/machines/${alert.machineId}`} className="hover:text-blue-600 hover:underline">
                        {alert.machineId}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{alert.type}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={alert.severity} />
                    </td>
                    <td className="px-3 py-2.5 text-slate-500">{alert.timestamp}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={alert.status} showDot={false} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Activity</h3>
              <p className="text-xs text-slate-500">Predictions, alerts &amp; maintenance</p>
            </div>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              Demo
            </span>
          </div>
          <div className="space-y-3.5">
            {DEMO_RECENT_ACTIVITY.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-blue-700">{item.category}</span>
                  <span className="text-slate-400">{item.time}</span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-800">{item.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* E. Machine Status Overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Machine Status Overview
            </h3>
            <p className="text-xs text-slate-500">
              Demonstration asset health and estimated risk snapshot
            </p>
          </div>
          <Link
            to="/machines"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Manage All Machines →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Machine Name</th>
                <th className="px-3 py-2.5">Machine ID</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Health Status</th>
                <th className="px-3 py-2.5">Risk % (Demo)</th>
                <th className="px-3 py-2.5">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {machines.slice(0, 6).map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    <Link to={`/machines/${m.id}`} className="hover:text-blue-600 hover:underline">
                      {m.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{m.id}</td>
                  <td className="px-3 py-2.5 text-slate-600">{m.location}</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={m.status} />
                  </td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                    {m.riskPercent}%
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">{m.lastUpdated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
