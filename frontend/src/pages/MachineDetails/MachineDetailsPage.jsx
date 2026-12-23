import {
  ArrowLeft,
  Flame,
  Gauge,
  RotateCw,
  Thermometer,
  Wrench,
} from 'lucide-react'
import { useEffect, useState } from 'react'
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
import PageHeader from '../../components/common/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import SensorCard from '../../components/machines/SensorCard'
import {
  getMachineAnomalies,
  getMachineById,
  getMachinePredictions,
  getMachineSensorHistory,
  getMaintenanceRecords,
} from '../../services/api'

export default function MachineDetailsPage() {
  const { id } = useParams()
  const [machine, setMachine] = useState(null)
  const [sensors, setSensors] = useState([])
  const [predictions, setPredictions] = useState([])
  const [anomalies, setAnomalies] = useState([])
  const [maintenance, setMaintenance] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    Promise.all([
      getMachineById(id),
      getMachineSensorHistory(id, { page: 1, page_size: 20 }),
      getMachinePredictions(id, { page: 1, page_size: 10 }),
      getMachineAnomalies(id, { page: 1, page_size: 10 }),
      getMaintenanceRecords({ machine_id: id, page: 1, page_size: 10 }),
    ])
      .then(([mData, sData, pData, aData, mntData]) => {
        if (cancelled) return
        setMachine(mData)
        setSensors((sData.items || []).slice().reverse())
        setPredictions(pData.items || [])
        setAnomalies(aData.items || [])
        setMaintenance(mntData.items || [])
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.response?.data?.detail || 'Unable to load machine details.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) {
    return <LoadingState message="Loading machine details from MySQL..." />
  }

  if (error || !machine) {
    return (
      <div className="space-y-4">
        <Link
          to="/machines"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Machines
        </Link>
        <ErrorState title="Machine not found" message={error || `Machine #${id} not found.`} />
      </div>
    )
  }

  const latest = sensors.length > 0 ? sensors[sensors.length - 1] : null
  const chartData = sensors.map((s) => ({
    time: new Date(s.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    process_temperature: s.process_temperature,
    torque: s.torque,
  }))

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
        title={`${machine.machine_name} (${machine.machine_code})`}
        subtitle={`${machine.machine_type} · ${machine.location}`}
        actions={<StatusBadge status={machine.operational_status} />}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Asset Metadata</h3>
        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-5">
          <div>
            <dt className="text-xs text-slate-500">Database ID</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">#{machine.id}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Machine Code</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">{machine.machine_code}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Category</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{machine.machine_type}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Location</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{machine.location}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Installation Date</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{machine.installation_date}</dd>
          </div>
        </dl>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Latest Sensor Readings
        </h3>
        {!latest ? (
          <EmptyState
            title="No sensor readings recorded yet"
            description="Record sensor telemetry on the Sensor Monitoring page."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <SensorCard
              label="Air Temperature"
              value={latest.air_temperature}
              unit="°C / K"
              icon={Thermometer}
            />
            <SensorCard
              label="Process Temperature"
              value={latest.process_temperature}
              unit="°C / K"
              icon={Flame}
            />
            <SensorCard
              label="Rotational Speed"
              value={latest.rotational_speed}
              unit="RPM"
              icon={RotateCw}
            />
            <SensorCard
              label="Torque"
              value={latest.torque}
              unit="Nm"
              icon={Gauge}
            />
            <SensorCard
              label="Tool Wear"
              value={latest.tool_wear}
              unit="min"
              icon={Wrench}
            />
          </div>
        )}
      </div>

      <ChartCard
        title="Sensor Trend Overview"
        subtitle="Recorded process temperature and torque history"
      >
        {chartData.length === 0 ? (
          <EmptyState title="No historical readings to chart" />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="process_temperature"
                  name="Process Temp"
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
        )}
      </ChartCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Recent Failure Predictions</h3>
          <div className="mt-3 space-y-2.5">
            {predictions.length === 0 ? (
              <p className="text-xs text-slate-500">No predictions recorded for this machine.</p>
            ) : (
              predictions.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{p.predicted_result}</span>
                    <StatusBadge status={p.risk_category} showDot={false} />
                  </div>
                  <p className="mt-1 text-slate-500">
                    {p.model_name} · {new Date(p.created_at).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Anomaly History</h3>
          <div className="mt-3 space-y-2.5">
            {anomalies.length === 0 ? (
              <p className="text-xs text-slate-500">No anomalies recorded for this machine.</p>
            ) : (
              anomalies.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">Score: {a.anomaly_score ?? '—'}</span>
                    <StatusBadge status={a.severity} showDot={false} />
                  </div>
                  <p className="mt-1 text-slate-600">{a.description}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Maintenance History</h3>
          <div className="mt-3 space-y-2.5">
            {maintenance.length === 0 ? (
              <p className="text-xs text-slate-500">No maintenance tasks logged for this machine.</p>
            ) : (
              maintenance.map((t) => (
                <div key={t.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">Task #{t.id}</span>
                    <StatusBadge status={t.status} showDot={false} />
                  </div>
                  <p className="mt-1 text-slate-600">{t.issue_description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
