import { ShieldAlert } from 'lucide-react'
import { useState } from 'react'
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
import FilterDropdown from '../../components/common/FilterDropdown'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import StatusBadge from '../../components/common/StatusBadge'
import { useAppState } from '../../context/AppStateContext'
import { DEMO_ANOMALIES, SENSOR_TIMESERIES_DATA } from '../../utils/demoData'

export default function AnomalyDetectionPage() {
  const { machines } = useAppState()
  const [selectedMachineId, setSelectedMachineId] = useState('All')

  const filteredAnomalies =
    selectedMachineId === 'All'
      ? DEMO_ANOMALIES
      : DEMO_ANOMALIES.filter((a) => a.machineId === selectedMachineId)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Anomaly Detection"
        subtitle="Monitor abnormal sensor behavior and review flagged operating deviations."
        badge="Isolation Forest Planned"
      />

      <DemoBanner
        tone="amber"
        title="Future ML Integration"
        message="Actual unsupervised anomaly detection (Isolation Forest) will be integrated in a future phase. Readings and anomaly records below are demonstration placeholders."
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <FilterDropdown
          label="Machine"
          value={selectedMachineId}
          onChange={setSelectedMachineId}
          options={[
            { value: 'All', label: 'All Machines' },
            ...machines.map((m) => ({ value: m.id, label: `${m.id} — ${m.name}` })),
          ]}
        />
        <span className="text-xs text-slate-500">
          Model target: <strong className="text-slate-700">Isolation Forest (Phase 3)</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Anomaly Score (Placeholder)"
          value="Pending Model"
          subtitle="Awaiting Isolation Forest scoring"
          icon={ShieldAlert}
          tone="blue"
        />
        <StatCard
          title="Normal Readings (Demo)"
          value="94.2%"
          subtitle="Within nominal operating bands"
          tone="green"
        />
        <StatCard
          title="Anomalous Readings (Demo)"
          value="5.8%"
          subtitle="Flagged in demonstration set"
          tone="red"
        />
      </div>

      <ChartCard
        title="Sensor Trend &amp; Deviation Window"
        subtitle="Process temperature and torque trend (Demo Data)"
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
                stroke="#ef4444"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">
          Recent Anomalies (Demo Data)
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Machine</th>
                <th className="px-3 py-2.5">Sensor</th>
                <th className="px-3 py-2.5">Observed</th>
                <th className="px-3 py-2.5">Expected Range</th>
                <th className="px-3 py-2.5">Severity</th>
                <th className="px-3 py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAnomalies.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-700">
                    {a.machineId}
                  </td>
                  <td className="px-3 py-2.5 text-slate-800">{a.sensor}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-900">{a.observedValue}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">{a.expectedRange}</td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={a.severity} />
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">{a.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
