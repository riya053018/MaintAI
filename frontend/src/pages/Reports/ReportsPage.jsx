import { Download, FileText } from 'lucide-react'
import { useState } from 'react'
import DemoBanner from '../../components/common/DemoBanner'
import FilterDropdown from '../../components/common/FilterDropdown'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import { useAppState } from '../../context/AppStateContext'
import { downloadCsv } from '../../utils/csvExport'
import { DEMO_ANOMALIES, DEMO_PREDICTION_HISTORY } from '../../utils/demoData'

export default function ReportsPage() {
  const { machines, maintenanceTasks } = useAppState()
  const [selectedMachine, setSelectedMachine] = useState('All')
  const [dateRange, setDateRange] = useState('7d')

  const scopedMachines =
    selectedMachine === 'All'
      ? machines
      : machines.filter((m) => m.id === selectedMachine)

  const scopedPredictions =
    selectedMachine === 'All'
      ? DEMO_PREDICTION_HISTORY
      : DEMO_PREDICTION_HISTORY.filter((p) => p.machineId === selectedMachine)

  const scopedAnomalies =
    selectedMachine === 'All'
      ? DEMO_ANOMALIES
      : DEMO_ANOMALIES.filter((a) => a.machineId === selectedMachine)

  const scopedMaintenance =
    selectedMachine === 'All'
      ? maintenanceTasks
      : maintenanceTasks.filter((t) => t.machineId === selectedMachine)

  const handleDownloadCsv = () => {
    const headers = [
      'Machine ID',
      'Machine Name',
      'Category',
      'Location',
      'Status',
      'Health Score (%)',
      'Risk (%) [Demo]',
      'Last Updated',
    ]
    const rows = scopedMachines.map((m) => [
      m.id,
      m.name,
      m.category,
      m.location,
      m.status,
      m.healthScore,
      m.riskPercent,
      m.lastUpdated,
    ])
    downloadCsv(`maintai-report-${selectedMachine.toLowerCase()}-${dateRange}.csv`, headers, rows)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports &amp; Export"
        subtitle="Review operational summaries and export available demonstration fleet data."
        badge="Demo Summary"
        actions={
          <>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </button>
            <button
              type="button"
              disabled
              title="PDF export requires a dedicated PDF generation module in a future phase"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-400 cursor-not-allowed"
            >
              <FileText className="h-4 w-4" />
              PDF Export (Planned)
            </button>
          </>
        }
      />

      <DemoBanner
        title="Demonstration Report Data"
        message="Downloading CSV genuinely exports the currently filtered demonstration machine summary. Model performance metrics are omitted until Phase 3 ML training."
      />

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <FilterDropdown
          label="Machine"
          value={selectedMachine}
          onChange={setSelectedMachine}
          options={[
            { value: 'All', label: 'All Machines' },
            ...machines.map((m) => ({ value: m.id, label: `${m.id} — ${m.name}` })),
          ]}
        />
        <FilterDropdown
          label="Date Range"
          value={dateRange}
          onChange={setDateRange}
          options={[
            { value: '24h', label: 'Last 24 Hours' },
            { value: '7d', label: 'Last 7 Days' },
            { value: '30d', label: 'Last 30 Days' },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Machine Health"
          value={`${scopedMachines.length} Assets`}
          subtitle={`${scopedMachines.filter((m) => m.status === 'Healthy').length} healthy (Demo)`}
          tone="green"
        />
        <StatCard
          title="Failure Predictions"
          value={scopedPredictions.length}
          subtitle="Demo history entries"
          tone="blue"
        />
        <StatCard
          title="Anomalies"
          value={scopedAnomalies.length}
          subtitle="Demo flagged events"
          tone="amber"
        />
        <StatCard
          title="Maintenance"
          value={scopedMaintenance.length}
          subtitle={`${scopedMaintenance.filter((t) => t.status === 'Pending').length} pending`}
          tone="slate"
        />
        <StatCard
          title="Model Performance"
          value="Pending"
          subtitle="No fabricated metrics"
          tone="slate"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Export Preview — Machine Health Summary (Demo)
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Health Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scopedMachines.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2.5 font-mono font-semibold">{m.id}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-900">{m.name}</td>
                  <td className="px-3 py-2.5 text-slate-600">{m.category}</td>
                  <td className="px-3 py-2.5 text-slate-600">{m.location}</td>
                  <td className="px-3 py-2.5">{m.status}</td>
                  <td className="px-3 py-2.5 font-semibold">{m.healthScore}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
