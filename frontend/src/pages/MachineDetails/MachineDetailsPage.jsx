import {
  ArrowLeft,
  Flame,
  Gauge,
  RotateCw,
  Thermometer,
  Wrench,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import ChartCard from '../../components/charts/ChartCard'
import DemoBanner from '../../components/common/DemoBanner'
import PageHeader from '../../components/common/PageHeader'
import { EmptyState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import SensorCard from '../../components/machines/SensorCard'
import { useAppState } from '../../context/AppStateContext'
import {
  DEMO_ANOMALIES,
  DEMO_PREDICTION_HISTORY,
  SENSOR_TIMESERIES_DATA,
} from '../../utils/demoData'

export default function MachineDetailsPage() {
  const { id } = useParams()
  const { machines, maintenanceTasks } = useAppState()

  const machine = machines.find((m) => m.id === id)

  if (!machine) {
    return (
      <div className="space-y-4">
        <Link
          to="/machines"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Machines
        </Link>
        <EmptyState
          title="Machine not found"
          description={`No machine with ID "${id}" exists in the current demonstration dataset.`}
        />
      </div>
    )
  }

  const machinePredictions = DEMO_PREDICTION_HISTORY.filter((p) => p.machineId === machine.id)
  const machineAnomalies = DEMO_ANOMALIES.filter((a) => a.machineId === machine.id)
  const machineMaintenance = maintenanceTasks.filter((t) => t.machineId === machine.id)

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/machines"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Machines
        </Link>
      </div>

      <PageHeader
        title={`${machine.name} (${machine.id})`}
        subtitle={`${machine.category} · ${machine.location}`}
        badge="Demo Asset View"
        actions={<StatusBadge status={machine.status} />}
      />

      <DemoBanner
        title="Demonstration Asset Profile"
        message="Sensor values, trend charts, and history tables below are demonstration data for UI verification."
      />

      {/* Overview & Metadata */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Machine Health Score (Demo)
          </p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-4xl font-bold text-slate-900">
              {machine.healthScore}%
            </span>
            <StatusBadge status={machine.status} />
          </div>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                machine.healthScore >= 80
                  ? 'bg-emerald-500'
                  : machine.healthScore >= 60
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${machine.healthScore}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Last updated: {machine.lastUpdated}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900">Asset Metadata</h3>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500">Machine ID</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900">{machine.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Category</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{machine.category}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Location</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{machine.location}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Installation Date</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{machine.installDate}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Manufacturer</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{machine.manufacturer || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Model</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{machine.model || '—'}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Latest Sensor Values */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Latest Sensor Readings (Demo)
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <SensorCard
            label="Air Temperature"
            value={machine.sensors.airTemp}
            unit="°C"
            normalRange="20 – 29 °C"
            isAbnormal={machine.sensors.airTemp > 29}
            icon={Thermometer}
          />
          <SensorCard
            label="Process Temperature"
            value={machine.sensors.processTemp}
            unit="°C"
            normalRange="30 – 42 °C"
            isAbnormal={machine.sensors.processTemp > 42}
            icon={Flame}
          />
          <SensorCard
            label="Rotational Speed"
            value={machine.sensors.rotationalSpeed}
            unit="RPM"
            normalRange="1250 – 1700 RPM"
            isAbnormal={machine.sensors.rotationalSpeed < 1250}
            icon={RotateCw}
          />
          <SensorCard
            label="Torque"
            value={machine.sensors.torque}
            unit="Nm"
            normalRange="25 – 55 Nm"
            isAbnormal={machine.sensors.torque > 55}
            icon={Gauge}
          />
          <SensorCard
            label="Tool Wear"
            value={machine.sensors.toolWear}
            unit="min"
            normalRange="0 – 180 min"
            isAbnormal={machine.sensors.toolWear > 180}
            icon={Wrench}
          />
        </div>
      </div>

      {/* Sensor Trend Chart */}
      <ChartCard
        title="Sensor Trend Overview"
        subtitle="Temperature and torque progression (Demo Data)"
        badge="Demo Data"
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={SENSOR_TIMESERIES_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="time" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="processTemp"
                name="Process Temp (°C)"
                stroke="#2563eb"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="torque"
                name="Torque (Nm)"
                stroke="#f59e0b"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* History Sections */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">
            Recent Failure Predictions
          </h3>
          <div className="mt-3 space-y-2.5">
            {machinePredictions.length === 0 ? (
              <p className="text-xs text-slate-500">No demo predictions recorded for this asset.</p>
            ) : (
              machinePredictions.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{p.result}</span>
                    <StatusBadge status={p.riskCategory} showDot={false} />
                  </div>
                  <p className="mt-1 text-slate-500">{p.date}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Anomaly History</h3>
          <div className="mt-3 space-y-2.5">
            {machineAnomalies.length === 0 ? (
              <p className="text-xs text-slate-500">No demo anomalies recorded for this asset.</p>
            ) : (
              machineAnomalies.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{a.sensor}</span>
                    <StatusBadge status={a.severity} showDot={false} />
                  </div>
                  <p className="mt-1 text-slate-600">Observed: {a.observedValue}</p>
                  <p className="text-slate-400">{a.timestamp}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Maintenance History</h3>
          <div className="mt-3 space-y-2.5">
            {machineMaintenance.length === 0 ? (
              <p className="text-xs text-slate-500">No maintenance tasks logged for this asset.</p>
            ) : (
              machineMaintenance.map((t) => (
                <div key={t.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{t.id}</span>
                    <StatusBadge status={t.status} showDot={false} />
                  </div>
                  <p className="mt-1 text-slate-600 line-clamp-2">{t.issue}</p>
                  <p className="mt-1 text-slate-400">Due: {t.dueDate}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
