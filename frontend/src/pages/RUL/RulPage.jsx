import { Gauge, Info } from 'lucide-react'
import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import ChartCard from '../../components/charts/ChartCard'
import DemoBanner from '../../components/common/DemoBanner'
import FilterDropdown from '../../components/common/FilterDropdown'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'
import { useAppState } from '../../context/AppStateContext'
import { DEMO_RUL_HISTORY, RUL_DEGRADATION_DATA } from '../../utils/demoData'

export default function RulPage() {
  const { machines } = useAppState()
  const [selectedMachineId, setSelectedMachineId] = useState(machines[0]?.id || 'MCH-101')
  const activeMachine = machines.find((m) => m.id === selectedMachineId) || machines[0]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Remaining Useful Life (RUL)"
        subtitle="Estimate remaining operational cycles before maintenance or end-of-life threshold."
        badge="NASA C-MAPSS Pipeline Planned"
      />

      <DemoBanner
        tone="amber"
        title="Separate Dataset &amp; Model Pipeline"
        message="RUL estimation uses the NASA C-MAPSS turbofan degradation dataset and dedicated regression/sequence models (Random Forest Regressor, XGBoost Regressor, LSTM) — separate from the AI4I failure classifier. Values shown are demonstration placeholders."
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <FilterDropdown
          label="Asset"
          value={selectedMachineId}
          onChange={setSelectedMachineId}
          options={machines.map((m) => ({
            value: m.id,
            label: `${m.id} — ${m.name}`,
          }))}
        />
        <StatusBadge status="Demo Preview" variant="info" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              RUL Overview ({activeMachine?.id})
            </h3>
          </div>
          <p className="text-xs text-slate-500">Estimated Remaining Cycles</p>
          <p className="text-2xl font-bold text-slate-900">
            Pending C-MAPSS Model
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>What RUL means:</strong> Remaining Useful Life estimates how many operational cycles or hours an asset can safely operate before its health index degrades below the failure threshold.
          </p>
        </div>

        <ChartCard
          title="Degradation Trend Curve"
          subtitle="Illustrative health index decline over operational cycles (Demo Data)"
          badge="Demo Data"
          className="lg:col-span-2"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={RUL_DEGRADATION_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="cycle"
                  label={{ value: 'Operational Cycles', position: 'insideBottom', offset: -2, fontSize: 11 }}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="healthIndex"
                  name="Health Index (%)"
                  stroke="#2563eb"
                  fill="#dbeafe"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <Info className="h-4 w-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Historical RUL Predictions (Demo Data)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Record ID</th>
                <th className="px-3 py-2.5">Machine ID</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Remaining Cycles</th>
                <th className="px-3 py-2.5">Trend</th>
                <th className="px-3 py-2.5">Target Dataset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DEMO_RUL_HISTORY.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{row.id}</td>
                  <td className="px-3 py-2.5 font-mono text-xs font-semibold text-slate-800">
                    {row.machineId}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">{row.date}</td>
                  <td className="px-3 py-2.5 text-xs font-medium text-slate-800">
                    {row.cyclesRemaining}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={row.trend} />
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">{row.dataset}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
